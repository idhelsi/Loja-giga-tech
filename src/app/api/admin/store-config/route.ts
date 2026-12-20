import {NextResponse} from 'next/server';
import {dbMissing, invalid, checkOrigin} from '@/lib/api';
import {hasDatabase} from '@/lib/db';
import {isAdmin, unauthorized} from '@/lib/auth';
import {storeConfigSchema} from '@/lib/validation';
import {
  getPixDiscountPercent,
  savePixDiscountPercent,
} from '@/lib/services/store-config';

// Configuração da loja (aba "Pagamento" do admin): % de desconto Pix.
// Só com ADMIN_TOKEN, igual ao resto do admin. GET devolve o % vivo
// (0 = desligado, inclusive sem banco/linha salva).
export async function GET(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  return NextResponse.json({pixDiscountPercent: await getPixDiscountPercent()});
}

export async function PUT(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  const o = checkOrigin(req);
  if (o) return o;
  if (!hasDatabase()) return dbMissing();
  const parsed = storeConfigSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return invalid('Desconto Pix inválido: informe um número inteiro de 0 a 50.', parsed.error.issues);
  return NextResponse.json({
    pixDiscountPercent: await savePixDiscountPercent(parsed.data.pixDiscountPercent),
  });
}
