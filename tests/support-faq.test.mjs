import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');

test('FAQ pública só ativa e escrita só admin protegido',()=>{
 const pub=read('src/app/api/faq/route.ts');
 assert.match(pub,/where:\{active:true\}/);
 assert.match(pub,/orderBy:\[\{sortOrder:'asc'\}/);
 assert.doesNotMatch(pub,/isAdmin|ADMIN_TOKEN/);
 const admin=read('src/app/api/admin/faq/route.ts');
 assert.match(admin,/export async function GET/);
 assert.match(admin,/export async function POST/);
 assert.match(admin,/isAdmin\(req\)/);
 assert.match(admin,/faqSchema\.safeParse/);
 assert.match(admin,/checkOrigin/);
 const adminId=read('src/app/api/admin/faq/[id]/route.ts');
 assert.match(adminId,/export async function PATCH/);
 assert.match(adminId,/export async function DELETE/);
 assert.match(adminId,/isAdmin\(req\)/);
 assert.match(adminId,/faqPatchSchema/);
 const adminPage=read('src/app/admin/page.tsx');
 assert.match(adminPage,/Perguntas frequentes \(\{faqs\.length\}\)/);
 assert.match(adminPage,/Nova pergunta/);
 assert.match(adminPage,/Editar pergunta/);
 assert.match(adminPage,/Ativa na loja/);
 assert.match(adminPage,/confirm\(`Excluir a pergunta/);
 assert.match(adminPage,/label="perguntas frequentes"/);
 assert.match(adminPage,/Conversas \(\{openSupport\} abertas\)/);
 assert.match(adminPage,/Veio da pergunta frequente/);
 // aba Entrega/frete continua existindo ao lado das novas
 assert.match(adminPage,/Tabela de entrega/);
});

test('FAQ inicial da Giga honesta, semeada sem sobrescrever o admin',()=>{
 const defaults=read('src/lib/faq-defaults.ts');
 for(const slug of ['entrega-boa-vista','frete-cep-peso','prazos-entrega','retirada','formas-pagamento','troca-devolucao-garantia','produto-sem-estoque','falar-com-a-loja'])
  assert.match(defaults,new RegExp(slug));
 assert.match(defaults,/Boa Vista/);
 assert.match(defaults,/CEP/);
 assert.match(defaults,/Em breve/);
 assert.match(defaults,/WhatsApp/);
 // nada de texto de jogo vazado do wow-ed
 assert.doesNotMatch(defaults,/gold|personagem|servidor|facção|rush|montaria/i);
 const seed=read('prisma/seed.ts');
 assert.match(seed,/prisma\.faq\.upsert/);
 assert.match(seed,/update:\{\}/);
 const migration=read('prisma/migrations/20261219060000_faq_support_account/migration.sql');
 assert.match(migration,/CREATE TABLE "Faq"/);
 assert.match(migration,/CREATE TABLE "SupportMessage"/);
 assert.match(migration,/CREATE TABLE "SupportReply"/);
 assert.match(migration,/ON CONFLICT \("slug"\) DO NOTHING/);
 assert.match(migration,/"customerId" TEXT/);
 assert.match(migration,/"faqQuestion" TEXT/);
 assert.doesNotMatch(migration,/gold|personagem/i);
});

test('chat exige login, vincula conta e pergunta de origem, sem nome/contato',()=>{
 const schema=read('prisma/schema.prisma');
 assert.match(schema,/model Faq/);
 assert.match(schema,/supportThreads SupportMessage\[\]/);
 assert.match(schema,/customer Customer\? @relation/);
 assert.match(schema,/faq Faq\? @relation/);
 assert.match(schema,/faqQuestion String\?/);
 assert.match(schema,/CUSTOMER/);
 const validation=read('src/lib/validation.ts');
 assert.match(validation,/supportSchema=z\.object\(\{message:/);
 assert.match(validation,/faqId:z\.string/);
 assert.doesNotMatch(validation,/supportSchema=z\.object\(\{name:/);
 const route=read('src/app/api/support/route.ts');
 assert.match(route,/const user=await currentUser\(\)/);
 assert.match(route,/if\(!user\)return unauthorized\(\)/);
 assert.match(route,/customerId:user\.id/);
 assert.match(route,/faqId:faq\?\.id\|\|null/);
 assert.match(route,/faqQuestion:faq\?\.question\|\|null/);
 assert.match(route,/where:\{id:parsed\.data\.faqId,active:true\}/);
 assert.match(route,/rateLimit/);
 assert.match(route,/checkOrigin/);
 const thread=read('src/app/api/support/[id]/route.ts');
 assert.match(thread,/where:\{id,customerId\}/);
 assert.match(thread,/author:'CUSTOMER'/);
 assert.doesNotMatch(thread,/x-support-token|tokenHash/);
 const dto=read('src/lib/services/support.ts');
 assert.doesNotMatch(dto,/tokenHash:|contact:|customerEmail/);
 const admin=read('src/app/api/admin/support/route.ts');
 assert.match(admin,/customer:\{select:\{id:true,name:true,email:true\}\}/);
 assert.match(admin,/faqQuestion:r\.faqQuestion/);
 assert.match(admin,/legacyVisitor:!r\.customer/);
});

test('experiência discreta: FAQ acordeão, busca, drawer e retorno pós-login',()=>{
 const faq=read('src/components/support-faq.tsx');
 assert.match(faq,/\/api\/faq/);
 assert.match(faq,/type="search"/);
 assert.match(faq,/aria-expanded=\{expanded\}/);
 assert.match(faq,/Ainda ficou alguma dúvida\?/);
 assert.match(faq,/support-discreet/);
 assert.match(faq,/takeSupportIntent/);
 assert.match(faq,/conversa/);
 const chat=read('src/components/support-chat.tsx');
 assert.match(chat,/role="dialog" aria-modal="true" aria-label="Conversa com a loja"/);
 assert.match(chat,/support-drawer/);
 assert.match(chat,/Entrar ou criar conta/);
 assert.match(chat,/giga-open-auth/);
 assert.match(chat,/giga-support-pending/);
 assert.match(chat,/rememberSupportIntent/);
 assert.match(chat,/Você veio da pergunta/);
 assert.match(chat,/Minhas conversas/);
 assert.match(chat,/Giga Tech/);
 assert.doesNotMatch(chat,/Seu nome|Contato \(e-mail ou telefone\)|Começar conversa|localStorage|wow-/);
 const css=read('src/app/globals.css');
 assert.match(css,/\.support-discreet\{[^}]*font-size:13px/);
 assert.match(css,/\.support-drawer\{position:fixed;right:0/);
 assert.match(read('src/app/pedidos/page.tsx'),/Minhas conversas com a loja/);
 assert.match(read('src/app/pedidos/page.tsx'),/\/duvidas\?conversa=/);
 // WhatsApp da loja continua onde já estava
 assert.match(read('src/components/ui.tsx'),/wa\.me\/5595981076408/);
 assert.match(read('src/components/header.tsx'),/Perguntas frequentes/);
 assert.match(read('src/components/header.tsx'),/WhatsApp da loja/);
});

test('só uma busca: header, sem campo duplicado no catálogo',()=>{
 const page=read('src/app/page.tsx');
 assert.doesNotMatch(page,/placeholder="Buscar produto\.\.\."/);
 assert.doesNotMatch(page,/defaultValue=\{q\}/);
 assert.match(page,/catalog-search-note/);
 assert.match(page,/Limpar busca/);
 assert.match(page,/\/?cat=\$\{cat\}#catalogo/);
 const header=read('src/components/header.tsx');
 assert.match(header,/Buscar produto ou palavra-chave/);
 assert.match(header,/shop-search-select-wrap/);
 assert.match(header,/shop-search-chevron/);
 const css=read('src/app/globals.css');
 assert.match(css,/\.shop-search select\{[^}]*appearance:none/);
 assert.match(css,/\.shop-search select:hover[^{]*\{background:transparent;border:0;box-shadow:none;outline:none\}/);
 assert.match(css,/\.shop-search:focus-within\{box-shadow:0 0 0 2px rgba\(6,237,157/);
});

test('carrinho e checkout respiram no desktop xl',()=>{
 const css=read('src/app/globals.css');
 assert.match(css,/@media\(min-width:1280px\)/);
 assert.match(css,/\.checkout-shell\{max-width:1480px/);
 assert.match(css,/\.checkout-grid\{grid-template-columns:minmax\(0,1\.9fr\) minmax\(360px,\.85fr\);gap:36px\}/);
 assert.match(css,/\.checkout-item\{grid-template-columns:128px minmax\(0,1fr\) auto;gap:22px/);
 assert.match(css,/\.panel\.cart-panel\{max-width:1180px/);
 assert.match(css,/@media\(min-width:1536px\)/);
 assert.match(css,/\.checkout-shell\{max-width:1560px\}/);
 assert.match(css,/\.panel\.cart-panel\{max-width:1280px\}/);
});
