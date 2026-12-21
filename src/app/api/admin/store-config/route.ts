import {NextResponse} from 'next/server';
import {dbMissing, invalid, checkOrigin} from '@/lib/api';
import {hasDatabase} from '@/lib/db';
import {isAdmin, unauthorized} from '@/lib/auth';
import {socialLinksSchema, storeConfigSchema} from '@/lib/validation';
import {
  getPixDiscountPercent,
  getSocialLinks,
  savePixDiscountPercent,
  saveSocialLinks,
} from '@/lib/services/store-config';

// Configuração da loja (abas "Pagamento" e "Redes sociais" do admin):
// % de desconto Pix e URLs das redes sociais do rodapé. Só com
// ADMIN_TOKEN, igual ao resto do admin. GET devolve os valores vivos
// (Pix 0 = desligado; redes no padrão só-Instagram sem linha salva).
// PUT aceita {pixDiscountPercent}, {socialLinks} ou os dois juntos.
export async function GET(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  return NextResponse.json({
    pixDiscountPercent: await getPixDiscountPercent(),
    socialLinks: await getSocialLinks(),
  });
}

export async function PUT(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  const o = checkOrigin(req);
  if (o) return o;
  if (!hasDatabase()) return dbMissing();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object')
    return invalid('Informe o desconto Pix ou as redes sociais para salvar.');

  const out: Record<string, unknown> = {};
  if ('pixDiscountPercent' in body) {
    const parsed = storeConfigSchema.safeParse(body);
    if (!parsed.success)
      return invalid('Desconto Pix inválido: informe um número inteiro de 0 a 50.', parsed.error.issues);
    out.pixDiscountPercent = await savePixDiscountPercent(parsed.data.pixDiscountPercent);
  }
  if ('socialLinks' in body) {
    const parsed = socialLinksSchema.safeParse(body.socialLinks);
    if (!parsed.success)
      return invalid(
        'Rede social inválida: use a URL completa (https://...) ou deixe o campo vazio para esconder o ícone.',
        parsed.error.issues,
      );
    out.socialLinks = await saveSocialLinks(parsed.data);
  }
  if (!Object.keys(out).length)
    return invalid('Informe o desconto Pix ou as redes sociais para salvar.');
  return NextResponse.json(out);
}
