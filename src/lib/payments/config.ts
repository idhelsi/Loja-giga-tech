import 'server-only';
import fs from 'node:fs';

export type PaymentProvider = 'mercado_pago' | 'inter';

// Demo é só para desenvolvimento local. Em produção, sem credenciais reais
// o checkout falha fechado antes de criar pedido ou baixar estoque.
export const demoPaymentsAllowed = () => process.env.NODE_ENV !== 'production';

const present = (value: string | undefined) => Boolean(value?.trim());
const filePresent = (value: string | undefined) => {
  if (!present(value)) return false;
  try { return fs.existsSync(value as string); } catch { return false; }
};

export function paymentProviderConfigured(provider: PaymentProvider): boolean {
  if (demoPaymentsAllowed()) return true;
  if (provider === 'mercado_pago') {
    return present(process.env.MERCADO_PAGO_ACCESS_TOKEN) &&
      present(process.env.MERCADO_PAGO_WEBHOOK_SECRET);
  }
  return present(process.env.INTER_CLIENT_ID) &&
    present(process.env.INTER_CLIENT_SECRET) &&
    present(process.env.INTER_PIX_KEY) &&
    present(process.env.INTER_WEBHOOK_SECRET) &&
    filePresent(process.env.INTER_CERT_PATH) &&
    filePresent(process.env.INTER_KEY_PATH);
}

// Estado público seguro para a tela: só booleanos, sem nomes de variáveis,
// sem indicar qual credencial falta e sem qualquer segredo.
export function publicPaymentAvailability() {
  const mercado_pago = paymentProviderConfigured('mercado_pago');
  const inter = paymentProviderConfigured('inter');
  return {mercado_pago, inter, onlinePaymentAvailable: mercado_pago || inter};
}

const SAFE_PAYMENT_KEYS = [
  'provider', 'status', 'externalId', 'preferenceId', 'txid',
  'paymentMethod', 'amountCents', 'currency',
] as const;

// Allowlist do que pode ser gravado em Payment.rawPayload. Resposta bruta
// de provedor/webhook nunca é persistida: ela pode trazer pagador, contato,
// endereço e outros dados que a loja não precisa guardar.
export function safePaymentPayload(input: Record<string, unknown>) {
  const safe: Record<string, string | number> = {};
  for (const key of SAFE_PAYMENT_KEYS) {
    const value = input[key];
    if (typeof value === 'string' && value) safe[key] = value.slice(0, 200);
    else if (typeof value === 'number' && Number.isFinite(value)) safe[key] = value;
  }
  return safe;
}
