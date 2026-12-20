import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  zoneForZip, quoteShipping, shippingCentsFor, billableKg,
  normalizeZip, formatWeight, DEFAULT_SHIPPING_CONFIG, hasFreeShipping,
} from '../src/lib/shipping.ts';
import { shippingConfigSchema, shippingQuoteSchema } from '../src/lib/validation.ts';

const read = f => fs.readFileSync(f, 'utf8');
const cents = (zip, grams, id, config, subtotal) =>
  quoteShipping(zip, grams, config, subtotal).options.find(o => o.id === id)?.cents;
const cloneConfig = () => JSON.parse(JSON.stringify(DEFAULT_SHIPPING_CONFIG));

test('zonas por CEP: Boa Vista, interior RR, Norte e resto do Brasil', () => {
  assert.equal(zoneForZip('69300-000'), 'boa_vista');
  assert.equal(zoneForZip('69339-999'), 'boa_vista');
  assert.equal(zoneForZip('69340-000'), 'interior_rr');
  assert.equal(zoneForZip('69389-999'), 'interior_rr');
  assert.equal(zoneForZip('69399-999'), 'interior_rr');
  // Sobreposição AM/RR: 69400–69499 é Roraima, não Amazonas.
  assert.equal(zoneForZip('69400-000'), 'interior_rr');
  assert.equal(zoneForZip('69499-999'), 'interior_rr');
  assert.equal(zoneForZip('69500-000'), 'norte'); // daqui em diante é AM
  // Região Norte: PA, AP, AM, AC, RO, TO
  assert.equal(zoneForZip('66000-000'), 'norte'); // Belém/PA
  assert.equal(zoneForZip('68899-999'), 'norte');
  assert.equal(zoneForZip('68900-000'), 'norte'); // Macapá/AP
  assert.equal(zoneForZip('69000-000'), 'norte'); // Manaus/AM
  assert.equal(zoneForZip('69299-999'), 'norte');
  assert.equal(zoneForZip('69899-999'), 'norte');
  assert.equal(zoneForZip('69900-000'), 'norte'); // Rio Branco/AC
  assert.equal(zoneForZip('76800-000'), 'norte'); // Porto Velho/RO
  assert.equal(zoneForZip('76999-999'), 'norte');
  assert.equal(zoneForZip('77000-000'), 'norte'); // Palmas/TO
  assert.equal(zoneForZip('77999-999'), 'norte');
  // Resto do Brasil
  assert.equal(zoneForZip('01310-100'), 'brasil'); // São Paulo/SP
  assert.equal(zoneForZip('20040-020'), 'brasil'); // Rio/RJ
  assert.equal(zoneForZip('90010-150'), 'brasil'); // Porto Alegre/RS
  assert.equal(zoneForZip('78000-000'), 'brasil'); // Cuiabá/MT (Centro-Oeste)
  assert.equal(zoneForZip('65999-999'), 'brasil'); // MA não é zona Norte aqui
  // CEP inválido não inventa zona
  assert.equal(zoneForZip('6930'), null);
  assert.equal(zoneForZip(''), null);
  assert.equal(zoneForZip(undefined), null);
  assert.equal(normalizeZip('69300-000'), '69300000');
});

test('valores padrão aprovados: base até 1kg + adicional por kg extra', () => {
  // Boa Vista R$10 + R$3/kg · interior RR R$25 + R$8/kg
  // Norte R$35 + R$12/kg · resto BR R$45 + R$15/kg
  assert.equal(cents('69300-000', 500, 'standard'), 1000);
  assert.equal(cents('69350-000', 500, 'standard'), 2500);
  assert.equal(cents('69000-000', 500, 'standard'), 3500);
  assert.equal(cents('01310-100', 500, 'standard'), 4500);
  assert.equal(cents('69300-000', 2000, 'standard'), 1000 + 300);
  assert.equal(cents('69350-000', 3000, 'standard'), 2500 + 2 * 800);
  assert.equal(cents('69000-000', 2500, 'standard'), 3500 + 2 * 1200);
  assert.equal(cents('01310-100', 4000, 'standard'), 4500 + 3 * 1500);
  // Prazos padrão da especificação
  assert.deepEqual(DEFAULT_SHIPPING_CONFIG.zones.boa_vista.standardDays, [1, 2]);
  assert.deepEqual(DEFAULT_SHIPPING_CONFIG.zones.interior_rr.standardDays, [3, 7]);
  assert.deepEqual(DEFAULT_SHIPPING_CONFIG.zones.norte.standardDays, [5, 10]);
  assert.deepEqual(DEFAULT_SHIPPING_CONFIG.zones.brasil.standardDays, [7, 15]);
  assert.equal(DEFAULT_SHIPPING_CONFIG.pickupEnabled, true);
  assert.equal(DEFAULT_SHIPPING_CONFIG.freeShippingAboveCents, 0);
});

test('peso arredonda para cima, mínimo 1kg, padrão 500g', () => {
  assert.equal(billableKg(1), 1);
  assert.equal(billableKg(1000), 1);
  assert.equal(billableKg(1001), 2);
  assert.equal(billableKg(0), 1);
  assert.equal(cents('69300-000', 1000, 'standard'), 1000);
  assert.equal(cents('69300-000', 1001, 'standard'), 1300);
  assert.equal(formatWeight(500), '500 g');
  assert.equal(formatWeight(1500), '1,5 kg');
});

test('retirada grátis; sem CEP válido só retirada; retirada desligada some', () => {
  for (const zip of ['69300-000', '01310-100', '', 'abc']) {
    assert.equal(cents(zip, 5000, 'pickup'), 0);
  }
  const semCep = quoteShipping('', 500);
  assert.equal(semCep.zone, null);
  assert.deepEqual(semCep.options.map(o => o.id), ['pickup']);
  assert.equal(shippingCentsFor(null, 'pickup', 500), 0);
  assert.throws(() => shippingCentsFor(null, 'standard', 500));

  const cfg = cloneConfig();
  cfg.pickupEnabled = false;
  assert.deepEqual(
    quoteShipping('69300-000', 500, cfg).options.map(o => o.id),
    ['standard', 'express'],
  );
  assert.deepEqual(quoteShipping('', 500, cfg).options, []);
});

test('zona desligada: sem entrega para o CEP, retirada continua', () => {
  const cfg = cloneConfig();
  cfg.zones.brasil.active = false;
  const q = quoteShipping('01310-100', 500, cfg);
  assert.equal(q.zone, 'brasil');
  assert.equal(q.zoneActive, false);
  assert.deepEqual(q.options.map(o => o.id), ['pickup']);
  assert.throws(() => shippingCentsFor('brasil', 'standard', 500, cfg), /indisponível/);
  // Outras zonas não são afetadas
  assert.equal(cents('69300-000', 500, 'standard', cfg), 1000);
});

test('expresso = padrão + adicional % configurável, arredondado ao real', () => {
  assert.equal(DEFAULT_SHIPPING_CONFIG.expressPercent, 80);
  assert.equal(cents('69300-000', 500, 'express'), 1800); // 10 + 80%
  assert.equal(cents('01310-100', 500, 'express'), 8100); // 45 + 80%
  assert.equal(cents('69300-000', 2000, 'express'), 2300); // 13 + 80% = 23,40 -> 23
  const cfg = cloneConfig();
  cfg.expressPercent = 50;
  assert.equal(cents('69300-000', 500, 'express', cfg), 1500);
  cfg.expressPercent = 0;
  assert.equal(cents('69300-000', 500, 'express', cfg), 1000);
  const q = quoteShipping('69300-000', 500);
  assert.deepEqual(q.options.map(o => o.id), ['pickup', 'standard', 'express']);
  assert.match(q.options[1].etaLabel, /dia/);
  assert.equal(q.zoneLabel, 'Boa Vista/RR');
});

test('frete grátis acima do limite zera só o padrão, não o expresso', () => {
  const cfg = cloneConfig();
  cfg.freeShippingAboveCents = 30000; // R$ 300
  assert.equal(hasFreeShipping(cfg, 29999), false);
  assert.equal(hasFreeShipping(cfg, 30000), true);
  assert.equal(cents('01310-100', 500, 'standard', cfg, 29999), 4500);
  assert.equal(cents('01310-100', 500, 'standard', cfg, 30000), 0);
  assert.equal(cents('01310-100', 500, 'express', cfg, 30000), 8100);
  const q = quoteShipping('01310-100', 500, cfg, 50000);
  assert.equal(q.options.find(o => o.id === 'standard').freeShipping, true);
  assert.match(q.options.find(o => o.id === 'standard').etaLabel, /frete grátis/);
  // Desligado (0) nunca zera, mesmo com subtotal alto
  assert.equal(cents('01310-100', 500, 'standard', DEFAULT_SHIPPING_CONFIG, 999999), 4500);
});

test('configuração do admin é validada: nada negativo, prazos coerentes', () => {
  assert.equal(shippingConfigSchema.safeParse(DEFAULT_SHIPPING_CONFIG).success, true);
  const bad = cloneConfig();
  bad.zones.boa_vista.baseCents = -1;
  assert.equal(shippingConfigSchema.safeParse(bad).success, false);
  const badDays = cloneConfig();
  badDays.zones.norte.standardDays = [10, 5];
  assert.equal(shippingConfigSchema.safeParse(badDays).success, false);
  const badPercent = cloneConfig();
  badPercent.expressPercent = 999;
  assert.equal(shippingConfigSchema.safeParse(badPercent).success, false);
  // Cotação exige itens ou peso
  assert.equal(shippingQuoteSchema.safeParse({ zip: '69300-000' }).success, false);
  assert.equal(shippingQuoteSchema.safeParse({ zip: '69300-000', weightGrams: 500 }).success, true);
  assert.equal(shippingQuoteSchema.safeParse({ zip: '69300-000', items: [{ slug: 'x', qty: 1 }] }).success, true);
});

test('frete recalculado no servidor com a config do banco e snapshot no pedido', () => {
  const svc = read('src/lib/services/checkout.ts');
  assert.match(svc, /getShippingConfig\(tx\)/);
  assert.match(svc, /quoteShipping\(a\?\.zip,totalWeightGrams,shippingConfig,subtotalCents\)/);
  assert.match(svc, /p\.weightGrams/);
  assert.match(svc, /shippingCents/);
  assert.match(svc, /totalCents=subtotalCents\+shippingCents/);
  assert.match(svc, /Retirada na loja está indisponível/);
  assert.match(svc, /Entrega indisponível para este CEP/);
  // frete entra como item da cobrança do Mercado Pago
  assert.match(svc, /Frete — /);
  const schema = read('src/lib/validation.ts');
  assert.match(schema, /shippingOption:shippingOptionSchema/);
  assert.doesNotMatch(schema, /shippingCents:z\./);
  const prisma = read('prisma/schema.prisma');
  assert.match(prisma, /weightGrams Int @default\(500\)/);
  assert.match(prisma, /shippingCents Int @default\(0\)/);
  assert.match(prisma, /shippingWeightGrams Int @default\(0\)/);
  assert.match(prisma, /model ShippingConfig/);
  assert.ok(fs.existsSync('prisma/migrations/20261219040000_shipping_frete/migration.sql'));
  const cfgMigration = read('prisma/migrations/20261219050000_shipping_config/migration.sql');
  assert.match(cfgMigration, /CREATE TABLE IF NOT EXISTS "ShippingConfig"/);
  assert.match(cfgMigration, /ON CONFLICT \("id"\) DO NOTHING/);
  // APIs: cotação pública com rate limit e config só com token do admin
  const quote = read('src/app/api/shipping/quote/route.ts');
  assert.match(quote, /rateLimit\(clientKey\(req,'shipping-quote'\),30\)/);
  assert.match(quote, /getShippingConfig\(\)/);
  const adminApi = read('src/app/api/admin/shipping/route.ts');
  assert.match(adminApi, /isAdmin\(req\)/);
  assert.match(adminApi, /shippingConfigSchema\.safeParse/);
  // checkout e produto cotam pela API; admin edita peso e a tabela
  assert.match(read('src/app/checkout/page.tsx'), /ShippingOptionsList/);
  assert.match(read('src/app/checkout/page.tsx'), /useShippingQuote/);
  assert.match(read('src/app/checkout/page.tsx'), /Nunca compartilhe sua senha/);
  assert.match(read('src/components/shipping-calculator.tsx'), /viacep\.com\.br/);
  assert.match(read('src/components/shipping-calculator.tsx'), /\/api\/shipping\/quote/);
  assert.match(read('src/app/produto/[slug]/page.tsx'), /ShippingCalculator/);
  const admin = read('src/app/admin/page.tsx');
  assert.match(admin, /Peso para o frete \(gramas\)/);
  assert.match(admin, /🚚 Entrega/);
  assert.match(admin, /Salvar tabela de entrega/);
  assert.match(admin, /\/api\/admin\/shipping/);
  // seed não sobrescreve ajuste do admin
  assert.match(read('prisma/seed.ts'), /shippingConfig\.upsert/);
  assert.match(read('prisma/seed.ts'), /update:\{\}/);
});
