// Desconto Pix configurável (aba "Pagamento" do admin). Módulo puro:
// a mesma conta roda no card, no carrinho, no checkout e — o que vale —
// de novo no servidor ao fechar o pedido, lendo o % do banco.
// O desconto é SÓ sobre os produtos (subtotal), nunca sobre o frete.
export const PIX_DISCOUNT_MAX = 50;

export type PaymentMethod = 'pix' | 'card';

/** % válido é inteiro de 0 a 50; qualquer outra coisa vira 0 (desligado). */
export function normalizePixDiscountPercent(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) return 0;
  if (value < 0 || value > PIX_DISCOUNT_MAX) return 0;
  return value;
}

/** Valor do desconto em centavos. Só Pix tem desconto; cartão = 0. */
export function pixDiscountCents(
  subtotalCents: number,
  percent: unknown,
  method: unknown,
): number {
  if (method !== 'pix') return 0;
  const pct = normalizePixDiscountPercent(percent);
  if (!pct || !Number.isFinite(subtotalCents) || subtotalCents <= 0) return 0;
  return Math.round((subtotalCents * pct) / 100);
}

/** Preço já com desconto Pix (para exibição no card/página do produto). */
export function pixPriceCents(priceCents: number, percent: unknown): number {
  if (!Number.isFinite(priceCents) || priceCents <= 0) return 0;
  return priceCents - pixDiscountCents(priceCents, percent, 'pix');
}
