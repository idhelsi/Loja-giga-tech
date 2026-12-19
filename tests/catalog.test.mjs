import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
test('catálogo contém categorias principais',()=>{const s=read('src/lib/product-types.ts');for(const c of ['relogios','smartwatches','audio','beleza','automotivo'])assert.match(s,new RegExp(c))});
test('schema possui modelos e carrinho persistido',()=>{const s=read('prisma/schema.prisma');for(const m of ['Product','Category','Order','OrderItem','Customer','Payment','AdminUser','Cart','CartItem','Session','Address'])assert.match(s,new RegExp(`model ${m}`))});
test('pagamentos MP e Inter com webhooks',()=>{assert.match(read('src/lib/payments/mercadopago.ts'),/mercado_pago/);assert.match(read('src/lib/payments/inter.ts'),/createInterPix/);assert.ok(fs.existsSync('src/app/api/webhooks/mercadopago/route.ts'))});
test('segurança: hash, cookie httpOnly, zod, IDOR pedidos',()=>{assert.match(read('src/lib/security.ts'),/scrypt/);assert.match(read('src/lib/security.ts'),/httpOnly:true/);assert.match(read('src/lib/validation.ts'),/z\.object/);assert.match(read('src/app/api/orders/route.ts'),/customerId:u\.id/)});
test('sem segredos óbvios no client',()=>{for(const f of ['src/app/admin/page.tsx','src/app/checkout/page.tsx','src/app/login/page.tsx'])assert.doesNotMatch(read(f),/MERCADO_PAGO_ACCESS_TOKEN|INTER_CLIENT_SECRET|AUTH_SECRET/)});
test('carrossel controlado no admin via featured',()=>{
 assert.match(read('prisma/schema.prisma'),/featured Boolean @default\(false\)/);
 assert.ok(fs.existsSync('prisma/migrations/20261219020000_product_featured/migration.sql'));
 assert.doesNotMatch(read('prisma/seed.ts'),/product\.upsert/);
 assert.equal(fs.existsSync('src/data/products.ts'),false);
 assert.match(read('src/app/api/admin/products/[id]/route.ts'),/isAdmin\(req\)/);
 assert.match(read('src/app/api/admin/products/[id]/route.ts'),/featuredPatchSchema/);
 assert.match(read('src/app/admin/page.tsx'),/Destaque carrossel/);
 assert.match(read('src/app/page.tsx'),/filter\(p=>p\.featured\)/);
 assert.match(read('src/app/page.tsx'),/all\.slice\(0,5\)/)});

test('avaliação 5 estrelas: modelo, API, cards, produto e moderação admin',()=>{
 assert.match(read('prisma/schema.prisma'),/model Review/);
 assert.match(read('prisma/schema.prisma'),/approved Boolean @default\(true\)/);
 assert.ok(fs.existsSync('prisma/migrations/20261219030000_product_reviews/migration.sql'));
 assert.match(read('src/lib/validation.ts'),/reviewSchema=z\.object/);
 assert.match(read('src/lib/validation.ts'),/rating:z\.number\(\)\.int\(\)\.min\(1\)\.max\(5\)/);
 const pub=read('src/app/api/reviews/route.ts');
 assert.match(pub,/reviewSchema\.safeParse/);assert.match(pub,/rateLimit\(clientKey\(req,'review'\),5/);
 assert.match(pub,/currentUser/);
 assert.match(read('src/lib/catalog.ts'),/ratingAverage/);
 assert.match(read('src/lib/catalog.ts'),/reviews:\{where:\{approved:true\}/);
 assert.match(read('src/components/product-card.tsx'),/RatingStars/);
 assert.match(read('src/app/produto/[slug]/page.tsx'),/ProductReviews/);
 assert.match(read('src/components/product-reviews.tsx'),/Avaliar este produto/);
 assert.match(read('src/app/api/admin/reviews/route.ts'),/isAdmin\(req\)/);
 assert.match(read('src/app/api/admin/reviews/[id]/route.ts'),/DELETE/);
 assert.match(read('src/app/admin/page.tsx'),/Avaliações \(/);
 assert.match(read('src/app/admin/page.tsx'),/Despublicar/);});
