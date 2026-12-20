import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const read=f=>fs.readFileSync(f,'utf8');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);

test('produção sem pagamento configurado: barreira 503 antes de pedido/estoque',()=>{
 const config=read('src/lib/payments/config.ts');
 assert.match(config,/demoPaymentsAllowed = \(\) => process\.env\.NODE_ENV !== 'production'/);
 assert.doesNotMatch(config,/ALLOW_DEMO_PAYMENTS/);
 assert.match(config,/paymentProviderConfigured/);
 const svc=read('src/lib/services/checkout.ts');
 assert.match(svc,/WhatsApp/);
 assert.match(svc,/CheckoutError\(PAYMENT_UNAVAILABLE_MESSAGE,503\)/);
 const assertAt=svc.indexOf('assertPaymentAvailable(d.provider)');
 assert.ok(assertAt>0&&assertAt<svc.indexOf('expireStalePendingOrders()'),'barreira antes de expirar/criar');
 assert.ok(assertAt<svc.indexOf('prisma.$transaction'),'barreira antes da transação');
 assert.ok(assertAt<svc.indexOf('stock:{decrement'),'barreira antes da baixa de estoque');
 assert.doesNotMatch(svc,/502/);
});

test('falha do provedor vira mensagem genérica 503, sem detalhe interno',()=>{
 const svc=read('src/lib/services/checkout.ts');
 assert.match(svc,/Não foi possível iniciar o pagamento agora\. Tente de novo em instantes\./);
 assert.match(svc,/cancelPendingOrder\(order\.id\)/);
 assert.doesNotMatch(svc,/e instanceof Error\?e\.message/);
 assert.doesNotMatch(read('src/lib/payments/mercadopago.ts'),/data\.message/);
 assert.doesNotMatch(read('src/lib/payments/inter.ts'),/reject\(new Error\(d\)\)/);
 assert.doesNotMatch(read('src/app/api/checkout/route.ts'),/parsed\.error\.issues/);
});

test('resposta do checkout mínima, sem ecoar dados pessoais',()=>{
 const svc=read('src/lib/services/checkout.ts');
 const dto=svc.slice(svc.indexOf('function checkoutResponse'),svc.indexOf('// Service de checkout'));
 assert.match(dto,/orderId:code/);assert.match(dto,/status:charge\.status/);
 assert.match(dto,/total,provider:charge\.provider/);
 assert.match(dto,/checkoutUrl/);assert.match(dto,/pixCopyPaste/);
 assert.doesNotMatch(dto,/customerName|customerEmail|shipRecipient|shipStreet|character|phone|raw|externalId|preferenceId/);
 assert.doesNotMatch(svc,/\.\.\.charge/);
});

test('rawPayload só sanitizado por allowlist, inclusive webhooks',()=>{
 const config=read('src/lib/payments/config.ts');
 assert.match(config,/SAFE_PAYMENT_KEYS/);assert.match(config,/safePaymentPayload/);
 assert.match(read('src/lib/services/checkout.ts'),/rawPayload:safePaymentPayload/);
 for(const f of ['src/app/api/webhooks/mercadopago/route.ts','src/app/api/webhooks/inter/route.ts']){
  const s=read(f);assert.match(s,/safePaymentPayload/);
  assert.doesNotMatch(s,/rawPayload: (pay|payload)/);
  assert.doesNotMatch(s,/message: '[^']*(_SECRET|_TOKEN|DATABASE_URL)/);
 }
 assert.doesNotMatch(read('src/lib/payments/inter.ts'),/raw\?:unknown|raw:cob/);
 assert.doesNotMatch(read('src/lib/payments/mercadopago.ts'),/raw:data/);
});

test('disponibilidade pública só booleanos e tela avisa antes dos dados',()=>{
 const route=read('src/app/api/checkout/availability/route.ts');
 assert.match(route,/publicPaymentAvailability/);
 assert.doesNotMatch(route,/process\.env|_SECRET|_TOKEN|DATABASE_URL/);
 const page=read('src/app/checkout/page.tsx');
 assert.match(page,/\/api\/checkout\/availability/);
 assert.match(page,/wa.me\/5595981076408/);
 assert.doesNotMatch(page,/Sem credenciais, demo/);
 assert.match(page,/onlinePaymentAvailable/);
});

test('nenhum segredo no cliente, logs ou DTOs de pedidos',()=>{
 const clientFiles=walk('src').filter(f=>f.endsWith('.tsx'));
 for(const f of clientFiles)assert.doesNotMatch(read(f),/MERCADO_PAGO_ACCESS_TOKEN|INTER_CLIENT_SECRET|_WEBHOOK_SECRET|AUTH_SECRET|ADMIN_TOKEN/,f);
 for(const f of walk('src'))assert.doesNotMatch(read(f),/console\.(log|error|warn|info)/,f);
 for(const f of ['src/app/api/orders/route.ts','src/app/api/admin/orders/route.ts']){
  const s=read(f);assert.doesNotMatch(s,/rawPayload|passwordHash|tokenHash/);
 }
 assert.doesNotMatch(read('src/lib/api.ts'),/message[^\n]*(_SECRET|_TOKEN|DATABASE_URL)|'[^']*(_SECRET|_TOKEN|DATABASE_URL)[^']* não configurad/);
});
