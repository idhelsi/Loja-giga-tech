import 'server-only';
import {prisma} from './db';
import type {Prisma} from '@prisma/client';

// Cancela um pedido ainda PENDING e devolve o estoque baixado no checkout.
// Idempotente: se o pedido já saiu de PENDING (pago, cancelado etc.), não faz nada.
export async function cancelPendingOrder(orderId: string) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const upd = await tx.order.updateMany({
      where: {id: orderId, status: 'PENDING'},
      data: {status: 'CANCELLED'},
    });
    if (!upd.count) return false;
    const items = await tx.orderItem.findMany({where: {orderId}});
    for (const item of items) {
      if (item.productId) {
        await tx.product.updateMany({
          where: {id: item.productId},
          data: {stock: {increment: item.quantity}},
        });
      }
    }
    return true;
  });
}

// Pedido PENDING abandonado (Pix não pago) não pode segurar o estoque para
// sempre: depois do prazo ele é cancelado e o estoque volta. O prazo é
// configurável por ORDER_PENDING_TTL_MINUTES (padrão 120 = 2h; o Pix do
// Inter já expira em 1h). A varredura roda de forma oportunista (catálogo e
// checkout), no máximo 1x por minuto por instância — sem depender de cron.
let lastSweep = 0;
export async function expireStalePendingOrders(now = new Date()) {
  if (now.getTime() - lastSweep < 60_000) return 0;
  lastSweep = now.getTime();
  const ttlMin = Number(process.env.ORDER_PENDING_TTL_MINUTES) || 120;
  const cutoff = new Date(now.getTime() - ttlMin * 60_000);
  const stale = await prisma.order.findMany({
    where: {
      status: 'PENDING',
      createdAt: {lt: cutoff},
      payments: {none: {status: 'APPROVED'}},
    },
    select: {id: true},
    take: 50,
  });
  let expired = 0;
  for (const {id} of stale) {
    if (await cancelPendingOrder(id)) {
      expired++;
      await prisma.payment.updateMany({
        where: {orderId: id, status: {in: ['PENDING', 'DEMO_PENDING']}},
        data: {status: 'CANCELLED'},
      });
    }
  }
  return expired;
}

// Confirma pagamento aprovado vindo de webhook.
// - PENDING -> PAID (caminho normal).
// - CANCELLED por expiração, mas o cliente pagou atrasado: só revive para
//   PAID se conseguir baixar o estoque de novo item a item; se algum item
//   já foi vendido para outro, desfaz as baixas e devolve 'needs_refund'
//   (pedido continua CANCELLED com pagamento APPROVED, visível no admin
//   para reembolso manual) em vez de vender o mesmo item duas vezes.
export async function confirmPaidOrder(orderId: string) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const upd = await tx.order.updateMany({
      where: {id: orderId, status: 'PENDING'},
      data: {status: 'PAID'},
    });
    if (upd.count) return 'paid' as const;
    const order = await tx.order.findUnique({where: {id: orderId}});
    if (!order || order.status !== 'CANCELLED') return 'ignored' as const;
    const items = await tx.orderItem.findMany({where: {orderId}});
    const taken: typeof items = [];
    for (const item of items) {
      if (!item.productId) continue;
      const dec = await tx.product.updateMany({
        where: {id: item.productId, stock: {gte: item.quantity}},
        data: {stock: {decrement: item.quantity}},
      });
      if (!dec.count) {
        for (const t of taken) {
          if (t.productId) {
            await tx.product.updateMany({
              where: {id: t.productId},
              data: {stock: {increment: t.quantity}},
            });
          }
        }
        return 'needs_refund' as const;
      }
      taken.push(item);
    }
    const revived = await tx.order.updateMany({
      where: {id: orderId, status: 'CANCELLED'},
      data: {status: 'PAID'},
    });
    if (!revived.count) return 'needs_refund' as const;
    return 'paid_late' as const;
  });
}
