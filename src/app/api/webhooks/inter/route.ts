import {NextResponse} from 'next/server';
import crypto from 'node:crypto';
import {prisma, hasDatabase} from '@/lib/db';
import {safePaymentPayload} from '@/lib/payments';
import {confirmPaidOrder} from '@/lib/orders';

function secretOk(req: Request) {
  const secret = process.env.INTER_WEBHOOK_SECRET;
  // Sem segredo configurado, recusa: senão qualquer pessoa que soubesse o
  // txid poderia marcar um pedido como pago com um POST forjado.
  if (!secret) return false;
  const given = req.headers.get('x-webhook-secret') || '';
  return given.length === secret.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!process.env.INTER_WEBHOOK_SECRET) {
    return NextResponse.json({ok: false}, {status: 503});
  }
  if (!secretOk(req)) return NextResponse.json({ok: false}, {status: 401});
  const payload = await req.json().catch(() => ({}));
  const entries = Array.isArray(payload.pix) ? payload.pix : [payload];
  if (hasDatabase()) {
    for (const pix of entries) {
      const txid = pix?.txid;
      if (!txid) continue;
      const payment = await prisma.payment.findFirst({
        where: {provider: 'INTER', externalId: String(txid)},
      });
      if (!payment || payment.status === 'APPROVED') continue;
      // Só confirma se o valor recebido bate com o valor do pedido.
      const receivedCents = Math.round(Number(pix.valor) * 100);
      if (!Number.isFinite(receivedCents) || receivedCents !== payment.amountCents) continue;
      await prisma.payment.update({
        where: {id: payment.id},
        data: {status: 'APPROVED', rawPayload: safePaymentPayload({provider: 'inter', status: 'APPROVED', txid: String(txid), amountCents: receivedCents, currency: 'BRL'})},
      });
      await confirmPaidOrder(payment.orderId);
    }
  }
  return NextResponse.json({ok: true});
}
