import 'server-only';
import {prisma, hasDatabase} from '../db';
import {normalizePixDiscountPercent} from '../pix-discount';
import {
  DEFAULT_SOCIAL_LINKS,
  normalizeSocialLinks,
  type SocialLinks,
} from '../social-links';
import type {Prisma} from '@prisma/client';

// Configuração viva da loja: linha única StoreConfig id="default".
// Guarda o % de desconto Pix (aba "Pagamento" do admin) e as URLs das
// redes sociais (aba "Redes sociais", ícones do rodapé). Sem banco,
// sem linha ou com erro de leitura: desconto 0 (desligado) e só o
// Instagram padrão — nunca quebra a venda nem o rodapé.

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

export async function getSocialLinks(): Promise<SocialLinks> {
  if (!hasDatabase()) return {...DEFAULT_SOCIAL_LINKS};
  try {
    const row = await prisma.storeConfig.findUnique({where: {id: 'default'}});
    // Sem linha salva ainda: padrão (só Instagram). Com linha, respeita
    // exatamente o que o admin salvou — inclusive apagar o Instagram.
    if (!row) return {...DEFAULT_SOCIAL_LINKS};
    return normalizeSocialLinks(row.socialLinks);
  } catch {
    return {...DEFAULT_SOCIAL_LINKS};
  }
}

export async function saveSocialLinks(links: SocialLinks): Promise<SocialLinks> {
  const socialLinks = normalizeSocialLinks(links);
  const row = await prisma.storeConfig.upsert({
    where: {id: 'default'},
    update: {socialLinks},
    create: {id: 'default', pixDiscountPercent: 0, socialLinks},
  });
  return normalizeSocialLinks(row.socialLinks);
}
