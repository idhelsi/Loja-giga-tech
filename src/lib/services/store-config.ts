import 'server-only';
import {prisma, hasDatabase} from '../db';
import {normalizePixDiscountPercent} from '../pix-discount';
import type {Prisma} from '@prisma/client';

// Configuração viva da loja: linha única StoreConfig id="default".
// Hoje guarda só o % de desconto Pix (aba "Pagamento" do admin).
// Sem banco, sem linha ou com erro de leitura, o desconto é 0
// (desligado) — nunca quebra a venda por causa da configuração.

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function getPixDiscountPercent(
  client: DbClient = prisma,
): Promise<number> {
  if (!hasDatabase()) return 0;
  try {
    const row = await client.storeConfig.findUnique({where: {id: 'default'}});
    return normalizePixDiscountPercent(row?.pixDiscountPercent);
  } catch {
    return 0;
  }
}

export async function savePixDiscountPercent(percent: number): Promise<number> {
  const pixDiscountPercent = normalizePixDiscountPercent(percent);
  const row = await prisma.storeConfig.upsert({
    where: {id: 'default'},
    update: {pixDiscountPercent},
    create: {id: 'default', pixDiscountPercent},
  });
  return normalizePixDiscountPercent(row.pixDiscountPercent);
}
