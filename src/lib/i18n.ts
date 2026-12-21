// Idioma/região da vitrine (rodapé estilo Nuuvem adaptado à Giga Tech).
// Dicionário simples e puro (testável no Node): traduz rodapé, header,
// busca e menu. O catálogo (nomes/descrições dos produtos) e as páginas
// de texto continuam em português — limitação avisada no rodapé quando
// o idioma escolhido não é o português.
export type Lang = 'pt' | 'en' | 'es';
export const LANGS: {code: Lang; label: string}[] = [
  {code: 'pt', label: 'Português'},
  {code: 'en', label: 'English'},
  {code: 'es', label: 'Español'},
];
export const isLang = (v: unknown): v is Lang =>
  v === 'pt' || v === 'en' || v === 'es';

export type Dict = typeof pt;
const pt = {
  follow: 'Seguir a Giga Tech',
  institutional: 'Institucional',
  help: 'Ajuda e atendimento',
  home: 'Início',
  catalog: 'Catálogo',
  myOrders: 'Meus pedidos',
  myAccount: 'Minha conta',
  profileLogin: 'Perfil / Entrar',
  myProfile: 'Meu perfil',
  myCart: 'Meu carrinho',
  faq: 'Perguntas frequentes',
  supportFaq: 'Suporte / FAQ',
  terms: 'Termos de uso',
  privacy: 'Privacidade',
  refund: 'Troca e reembolso',
  whatsappStore: 'WhatsApp da loja',
  paymentMethod: 'Forma de pagamento',
  pixManual: 'Pix (combinado pelo WhatsApp)',
  onlinePaymentSoon: 'Pagamento online: em breve',
  language: 'Idioma',
  region: 'Região',
  searchCountry: 'Buscar país',
  regionWarning:
    'Entregas e preços em reais (BRL) valem para o Brasil. Para outro país, fale com a loja antes de comprar.',
  catalogPtNote:
    'O catálogo e as páginas de texto continuam em português; só o menu, a busca e o rodapé mudam de idioma.',
  rights: '© GIGA TECH RR - Todos os direitos reservados.',
  openMenu: 'Abrir menu',
  closeMenu: 'Fechar menu',
  storeMenu: 'Menu da loja',
  mainNav: 'Navegação principal',
  categories: 'Categorias',
  all: 'Tudo',
  search: 'Buscar',
  searchLabel: 'Buscar produto ou palavra-chave',
  searchCategory: 'Categoria da busca',
  cart: 'Carrinho',
  cartSummary: 'Resumo do carrinho',
  closeCart: 'Fechar carrinho',
  cartEmpty: 'Seu carrinho está vazio.',
  viewCatalog: 'Ver catálogo',
  subtotal: 'Subtotal:',
  checkout: 'Finalizar',
  viewCart: 'Ver carrinho',
  remove: 'Remover',
  login: 'Entrar',
  logout: 'Sair',
  hello: 'Olá',
  accountMenu: 'Menu da minha conta',
  categoryLabels: {
    relogios: 'Relógios',
    smartwatches: 'Smartwatches',
    audio: 'Áudio',
    beleza: 'Beleza',
    automotivo: 'Automotivo',
  } as Record<string, string>,
};
const en: Dict = {
  follow: 'Follow Giga Tech',
  institutional: 'Company',
  help: 'Help & support',
  home: 'Home',
  catalog: 'Catalog',
  myOrders: 'My orders',
  myAccount: 'My account',
  profileLogin: 'Profile / Sign in',
  myProfile: 'My profile',
  myCart: 'My cart',
  faq: 'Frequently asked questions',
  supportFaq: 'Support / FAQ',
  terms: 'Terms of use',
  privacy: 'Privacy',
  refund: 'Exchanges & refunds',
  whatsappStore: 'Store WhatsApp',
  paymentMethod: 'Payment method',
  pixManual: 'Pix (arranged via WhatsApp)',
  onlinePaymentSoon: 'Online payment: coming soon',
  language: 'Language',
  region: 'Region',
  searchCountry: 'Search country',
  regionWarning:
    'Delivery and prices in Brazilian reais (BRL) apply to Brazil. For another country, contact the store before buying.',
  catalogPtNote:
    'The catalog and text pages remain in Portuguese; only the menu, search and footer change language.',
  rights: '© GIGA TECH RR - All rights reserved.',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  storeMenu: 'Store menu',
  mainNav: 'Main navigation',
  categories: 'Categories',
  all: 'All',
  search: 'Search',
  searchLabel: 'Search for a product or keyword',
  searchCategory: 'Search category',
  cart: 'Cart',
  cartSummary: 'Cart summary',
  closeCart: 'Close cart',
  cartEmpty: 'Your cart is empty.',
  viewCatalog: 'View catalog',
  subtotal: 'Subtotal:',
  checkout: 'Checkout',
  viewCart: 'View cart',
  remove: 'Remove',
  login: 'Sign in',
  logout: 'Sign out',
  hello: 'Hello',
  accountMenu: 'My account menu',
  categoryLabels: {
    relogios: 'Watches',
    smartwatches: 'Smartwatches',
    audio: 'Audio',
    beleza: 'Beauty',
    automotivo: 'Automotive',
  },
};
const es: Dict = {
  follow: 'Seguir a Giga Tech',
  institutional: 'Institucional',
  help: 'Ayuda y atención',
  home: 'Inicio',
  catalog: 'Catálogo',
  myOrders: 'Mis pedidos',
  myAccount: 'Mi cuenta',
  profileLogin: 'Perfil / Entrar',
  myProfile: 'Mi perfil',
  myCart: 'Mi carrito',
  faq: 'Preguntas frecuentes',
  supportFaq: 'Soporte / FAQ',
  terms: 'Términos de uso',
  privacy: 'Privacidad',
  refund: 'Cambios y reembolsos',
  whatsappStore: 'WhatsApp de la tienda',
  paymentMethod: 'Forma de pago',
  pixManual: 'Pix (acordado por WhatsApp)',
  onlinePaymentSoon: 'Pago en línea: próximamente',
  language: 'Idioma',
  region: 'Región',
  searchCountry: 'Buscar país',
  regionWarning:
    'Las entregas y los precios en reales (BRL) valen para Brasil. Para otro país, habla con la tienda antes de comprar.',
  catalogPtNote:
    'El catálogo y las páginas de texto siguen en portugués; solo el menú, la búsqueda y el pie de página cambian de idioma.',
  rights: '© GIGA TECH RR - Todos los derechos reservados.',
  openMenu: 'Abrir menú',
  closeMenu: 'Cerrar menú',
  storeMenu: 'Menú de la tienda',
  mainNav: 'Navegación principal',
  categories: 'Categorías',
  all: 'Todo',
  search: 'Buscar',
  searchLabel: 'Buscar producto o palabra clave',
  searchCategory: 'Categoría de búsqueda',
  cart: 'Carrito',
  cartSummary: 'Resumen del carrito',
  closeCart: 'Cerrar carrito',
  cartEmpty: 'Tu carrito está vacío.',
  viewCatalog: 'Ver catálogo',
  subtotal: 'Subtotal:',
  checkout: 'Finalizar',
  viewCart: 'Ver carrito',
  remove: 'Quitar',
  login: 'Entrar',
  logout: 'Salir',
  hello: 'Hola',
  accountMenu: 'Menú de mi cuenta',
  categoryLabels: {
    relogios: 'Relojes',
    smartwatches: 'Smartwatches',
    audio: 'Audio',
    beleza: 'Belleza',
    automotivo: 'Automotriz',
  },
};
export const DICTIONARIES: Record<Lang, Dict> = {pt, en, es};

// Países do seletor de região (nome em português; a tela localiza com
// Intl.DisplayNames quando possível). Padrão: Brasil.
export type Country = {code: string; name: string};
export const COUNTRIES: Country[] = [
  ['BR', 'Brasil'], ['AR', 'Argentina'], ['BO', 'Bolívia'], ['CL', 'Chile'],
  ['CO', 'Colômbia'], ['CR', 'Costa Rica'], ['CU', 'Cuba'], ['DO', 'República Dominicana'],
  ['EC', 'Equador'], ['SV', 'El Salvador'], ['GT', 'Guatemala'], ['GY', 'Guiana'],
  ['HT', 'Haiti'], ['HN', 'Honduras'], ['MX', 'México'], ['NI', 'Nicarágua'],
  ['PA', 'Panamá'], ['PY', 'Paraguai'], ['PE', 'Peru'], ['PR', 'Porto Rico'],
  ['UY', 'Uruguai'], ['VE', 'Venezuela'], ['US', 'Estados Unidos'], ['CA', 'Canadá'],
  ['PT', 'Portugal'], ['ES', 'Espanha'], ['FR', 'França'], ['DE', 'Alemanha'],
  ['IT', 'Itália'], ['GB', 'Reino Unido'], ['IE', 'Irlanda'], ['NL', 'Holanda'],
  ['BE', 'Bélgica'], ['CH', 'Suíça'], ['AT', 'Áustria'], ['SE', 'Suécia'],
  ['NO', 'Noruega'], ['DK', 'Dinamarca'], ['FI', 'Finlândia'], ['PL', 'Polônia'],
  ['CZ', 'Tchéquia'], ['HU', 'Hungria'], ['RO', 'Romênia'], ['GR', 'Grécia'],
  ['TR', 'Turquia'], ['RU', 'Rússia'], ['UA', 'Ucrânia'], ['JP', 'Japão'],
  ['KR', 'Coreia do Sul'], ['CN', 'China'], ['IN', 'Índia'], ['ID', 'Indonésia'],
  ['TH', 'Tailândia'], ['VN', 'Vietnã'], ['PH', 'Filipinas'], ['MY', 'Malásia'],
  ['SG', 'Singapura'], ['AU', 'Austrália'], ['NZ', 'Nova Zelândia'], ['ZA', 'África do Sul'],
  ['NG', 'Nigéria'], ['KE', 'Quênia'], ['EG', 'Egito'], ['MA', 'Marrocos'],
  ['AO', 'Angola'], ['MZ', 'Moçambique'], ['CV', 'Cabo Verde'], ['AE', 'Emirados Árabes Unidos'],
  ['SA', 'Arábia Saudita'], ['IL', 'Israel'],
].map(([code, name]) => ({code, name}));
export const DEFAULT_REGION = 'BR';
export const isCountryCode = (v: unknown): v is string =>
  typeof v === 'string' && COUNTRIES.some(c => c.code === v);
// Bandeira emoji a partir do código ISO (regional indicators).
export const flagEmoji = (code: string): string =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...code].map(ch => 0x1f1e6 + ch.charCodeAt(0) - 65))
    : '🌐';
const fold = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const filterCountries = (query: string): Country[] => {
  const q = fold(query.trim());
  if (!q) return COUNTRIES;
  return COUNTRIES.filter(
    c => fold(c.name).includes(q) || c.code.toLowerCase() === q,
  );
};
