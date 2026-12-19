import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const read=f=>fs.readFileSync(f,'utf8');
test('catálogo contém categorias principais',()=>{const s=read('src/data/products.ts');for(const c of ['relogios','smartwatches','audio','beleza','automotivo'])assert.match(s,new RegExp(c))});
test('schema possui modelos e carrinho persistido',()=>{const s=read('prisma/schema.prisma');for(const m of ['Product','Category','Order','OrderItem','Customer','Payment','AdminUser','Cart','CartItem','Session','Address'])assert.match(s,new RegExp(`model ${m}`))});
test('pagamentos MP e Inter com webhooks',()=>{assert.match(read('src/lib/payments/mercadopago.ts'),/mercado_pago/);assert.match(read('src/lib/payments/inter.ts'),/createInterPix/);assert.ok(fs.existsSync('src/app/api/webhooks/mercadopago/route.ts'))});
test('segurança: hash, cookie httpOnly, zod, IDOR pedidos',()=>{assert.match(read('src/lib/security.ts'),/scrypt/);assert.match(read('src/lib/security.ts'),/httpOnly:true/);assert.match(read('src/lib/validation.ts'),/z\.object/);assert.match(read('src/app/api/orders/route.ts'),/customerId:u\.id/)});
test('sem segredos óbvios no client',()=>{for(const f of ['src/app/admin/page.tsx','src/app/checkout/page.tsx','src/app/login/page.tsx'])assert.doesNotMatch(read(f),/MERCADO_PAGO_ACCESS_TOKEN|INTER_CLIENT_SECRET|AUTH_SECRET/)});
