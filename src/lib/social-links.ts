// Redes sociais da loja (aba "Redes sociais" do admin, ícones no rodapé).
// Puro e testável no Node. Padrão: só o Instagram real da Giga Tech;
// as demais redes começam vazias e o ícone só aparece com URL válida.
export const SOCIAL_NETWORKS = [
  {key: 'instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/giga_techimport/'},
  {key: 'facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/sua-pagina'},
  {key: 'x', label: 'X', placeholder: 'https://x.com/seu-perfil'},
  {key: 'youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@seu-canal'},
  {key: 'tiktok', label: 'TikTok', placeholder: 'https://www.tiktok.com/@seu-perfil'},
  {key: 'discord', label: 'Discord', placeholder: 'https://discord.gg/seu-servidor'},
  {key: 'twitch', label: 'Twitch', placeholder: 'https://www.twitch.tv/seu-canal'},
  {key: 'linkedin', label: 'LinkedIn', placeholder: 'https://www.linkedin.com/company/sua-empresa'},
] as const;
export type SocialKey = (typeof SOCIAL_NETWORKS)[number]['key'];
export type SocialLinks = Record<SocialKey, string>;
export const SOCIAL_KEYS = SOCIAL_NETWORKS.map(n => n.key) as SocialKey[];

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  instagram: 'https://www.instagram.com/giga_techimport/',
  facebook: '',
  x: '',
  youtube: '',
  tiktok: '',
  discord: '',
  twitch: '',
  linkedin: '',
};

// URL de rede social válida: http(s) com domínio de verdade. Vazio é
// válido no formulário (significa "não mostrar o ícone"), mas não é
// uma URL exibível.
export function isValidSocialUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 500) return false;
  try {
    const u = new URL(v);
    return (
      (u.protocol === 'https:' || u.protocol === 'http:') &&
      u.hostname.includes('.') &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}

// Leitura tolerante do banco/API: mantém só chaves conhecidas com URL
// válida; o resto vira vazio (ícone escondido). Sem entrada nenhuma,
// devolve o padrão (só Instagram).
export function normalizeSocialLinks(input: unknown): SocialLinks {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {...DEFAULT_SOCIAL_LINKS};
  }
  const src = input as Record<string, unknown>;
  const out = {} as SocialLinks;
  for (const key of SOCIAL_KEYS) {
    const v = src[key];
    out[key] = isValidSocialUrl(v) ? v.trim() : '';
  }
  return out;
}

// Só as redes com URL válida, na ordem fixa de exibição do rodapé.
export function visibleSocialLinks(
  links: SocialLinks,
): {key: SocialKey; label: string; url: string}[] {
  return SOCIAL_NETWORKS.flatMap(n =>
    isValidSocialUrl(links[n.key])
      ? [{key: n.key, label: n.label, url: links[n.key].trim()}]
      : [],
  );
}
