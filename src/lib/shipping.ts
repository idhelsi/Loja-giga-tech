// Frete por tabela própria da Giga Tech (sem transportadora por enquanto).
//
// A configuração VIVA fica no banco (model ShippingConfig) e o Douglas
// edita na aba "Entrega" do admin — valores por zona, prazos, retirada,
// frete grátis e adicional do expresso. Este módulo é puro (sem banco,
// sem rede): recebe a configuração pronta e faz a conta. A mesma conta
// roda na cotação (API) e — o que vale — de novo no servidor na hora de
// fechar o pedido, com o peso real gravado no produto. Valor de frete
// vindo do navegador nunca é aceito.
//
// DEFAULT_SHIPPING_CONFIG é o ponto de partida aprovado em 2026-12-19 e
// também o fallback se o banco estiver sem a linha de configuração:
//   baseCents    = preço até 1 kg
//   extraKgCents = quanto soma por cada kg extra inteiro (peso total
//                  arredonda para cima: 1,1 kg cobra como 2 kg)
//   standardDays / expressDays = prazo estimado em dias úteis [mín, máx]
//   expressPercent = adicional do expresso sobre o padrão, em %
//                    (80 = padrão + 80%, arredondado ao real inteiro)
//   freeShippingAboveCents = frete grátis no PADRÃO para pedidos a
//                    partir desse subtotal (0 = desligado). O expresso
//                    continua cobrado pelo valor cheio + adicional.
//
// Zonas pelo CEP (origem Boa Vista/RR):
//   Boa Vista/RR .... 69300-000 a 69339-999
//   Interior de RR .. 69340-000 a 69499-999 (69390+ é faixa reservada de
//                     RR; tratamos como interior para nunca cobrar
//                     "Norte" de quem está em Roraima — RR tem prioridade
//                     sobre a faixa 69400–69899 do Amazonas)
//   Região Norte .... PA 66000–68899, AP 68900–68999, AM 69000–69299 e
//                     69400–69899, AC 69900–69999, RO 76800–76999,
//                     TO 77000–77999
//   Resto do Brasil . qualquer outro CEP válido

export type ShippingZoneId = 'boa_vista' | 'interior_rr' | 'norte' | 'brasil';
export type ShippingOptionId = 'pickup' | 'standard' | 'express';

export type ShippingZoneConfig = {
  label: string;
  baseCents: number;
  extraKgCents: number;
  standardDays: [number, number];
  expressDays: [number, number];
  active: boolean;
};

export type ShippingConfigData = {
  pickupEnabled: boolean;
  freeShippingAboveCents: number;
  expressPercent: number;
  zones: Record<ShippingZoneId, ShippingZoneConfig>;
};

export type ShippingOption = {
  id: ShippingOptionId;
  label: string;
  cents: number;
  etaLabel: string;
  zone: ShippingZoneId | null;
  zoneLabel: string | null;
  // true quando o padrão saiu grátis pelo limite de frete grátis.
  freeShipping?: boolean;
};

export const SHIPPING_ZONE_IDS: ShippingZoneId[] = [
  'boa_vista', 'interior_rr', 'norte', 'brasil',
];

export const DEFAULT_SHIPPING_CONFIG: ShippingConfigData = {
  pickupEnabled: true,
  freeShippingAboveCents: 0,
  expressPercent: 80,
  zones: {
    boa_vista: {
      label: 'Boa Vista/RR',
      baseCents: 1000, // R$ 10,00 até 1 kg
      extraKgCents: 300, // + R$ 3,00 por kg extra
      standardDays: [1, 2],
      expressDays: [0, 1],
      active: true,
    },
    interior_rr: {
      label: 'Interior de Roraima',
      baseCents: 2500, // R$ 25,00 até 1 kg
      extraKgCents: 800, // + R$ 8,00 por kg extra
      standardDays: [3, 7],
      expressDays: [2, 4],
      active: true,
    },
    norte: {
      label: 'Região Norte',
      baseCents: 3500, // R$ 35,00 até 1 kg
      extraKgCents: 1200, // + R$ 12,00 por kg extra
      standardDays: [5, 10],
      expressDays: [3, 7],
      active: true,
    },
    brasil: {
      label: 'Resto do Brasil',
      baseCents: 4500, // R$ 45,00 até 1 kg
      extraKgCents: 1500, // + R$ 15,00 por kg extra
      standardDays: [7, 15],
      expressDays: [4, 9],
      active: true,
    },
  },
};

export const SHIPPING_OPTION_LABELS: Record<ShippingOptionId, string> = {
  pickup: 'Retirada na loja',
  standard: 'Entrega econômica',
  express: 'Entrega expressa',
};

// Peso padrão quando o produto ainda não foi pesado no admin.
export const DEFAULT_WEIGHT_GRAMS = 500;

/** Só os dígitos do CEP; devolve '' se não tiver 8 dígitos. */
export function normalizeZip(zip: string | null | undefined): string {
  const digits = String(zip ?? '').replace(/\D/g, '');
  return digits.length === 8 ? digits : '';
}

export function formatZip(zip: string | null | undefined): string {
  const d = normalizeZip(zip);
  return d ? `${d.slice(0, 5)}-${d.slice(5)}` : String(zip ?? '');
}

/** Zona de frete do CEP, ou null se o CEP não tiver 8 dígitos. */
export function zoneForZip(zip: string | null | undefined): ShippingZoneId | null {
  const d = normalizeZip(zip);
  if (!d) return null;
  const prefix = Number(d.slice(0, 5));
  if (prefix >= 69300 && prefix <= 69339) return 'boa_vista';
  // Roraima inteiro antes do Amazonas: 69400–69499 é RR, não AM.
  if (prefix >= 69340 && prefix <= 69499) return 'interior_rr';
  const norte =
    (prefix >= 66000 && prefix <= 68899) || // PA
    (prefix >= 68900 && prefix <= 68999) || // AP
    (prefix >= 69000 && prefix <= 69299) || // AM (capital e entorno)
    (prefix >= 69400 && prefix <= 69899) || // AM (interior)
    (prefix >= 69900 && prefix <= 69999) || // AC
    (prefix >= 76800 && prefix <= 76999) || // RO
    (prefix >= 77000 && prefix <= 77999); // TO
  return norte ? 'norte' : 'brasil';
}

/** Kg cobrados: peso total arredondado para cima, mínimo 1 kg. */
export function billableKg(weightGrams: number): number {
  const grams = Number.isFinite(weightGrams) && weightGrams > 0 ? weightGrams : DEFAULT_WEIGHT_GRAMS;
  return Math.max(1, Math.ceil(grams / 1000));
}

function etaLabel(days: [number, number]): string {
  const [min, max] = days;
  if (min === 0 && max <= 1) return 'hoje ou no próximo dia útil';
  if (min === max) return min === 1 ? '1 dia útil' : `${min} dias úteis`;
  return `${min} a ${max} dias úteis`;
}

/** O pedido atingiu o limite de frete grátis (só vale para o padrão)? */
export function hasFreeShipping(
  config: ShippingConfigData,
  subtotalCents: number | undefined,
): boolean {
  return config.freeShippingAboveCents > 0
    && typeof subtotalCents === 'number'
    && subtotalCents >= config.freeShippingAboveCents;
}

/**
 * Preço (centavos) de uma opção para a zona/peso. Retirada é sempre 0.
 * Lança erro se a zona estiver desligada ou o CEP for inválido — quem
 * chama (checkout) transforma isso em mensagem clara para o cliente.
 */
export function shippingCentsFor(
  zone: ShippingZoneId | null,
  option: ShippingOptionId,
  weightGrams: number,
  config: ShippingConfigData = DEFAULT_SHIPPING_CONFIG,
  subtotalCents?: number,
): number {
  if (option === 'pickup') return 0;
  if (!zone) throw new Error('CEP inválido para calcular o frete');
  const z = config.zones[zone];
  if (!z.active) throw new Error('Entrega indisponível para este CEP no momento');
  const standard = z.baseCents + (billableKg(weightGrams) - 1) * z.extraKgCents;
  if (option === 'standard')
    return hasFreeShipping(config, subtotalCents) ? 0 : standard;
  // Expresso: padrão cheio + adicional %, arredondado ao real inteiro.
  // Frete grátis não zera o expresso (regra mostrada no admin).
  return Math.round((standard * (1 + config.expressPercent / 100)) / 100) * 100;
}

/**
 * Opções para mostrar ao cliente: retirada (se ligada) + econômica e
 * expressa quando o CEP é válido e a zona está ativa. Sem CEP válido,
 * zone vem null; zona desligada vem com zoneActive=false e sem opções
 * de entrega (só retirada, se ligada).
 */
export function quoteShipping(
  zip: string | null | undefined,
  weightGrams: number,
  config: ShippingConfigData = DEFAULT_SHIPPING_CONFIG,
  subtotalCents?: number,
): {
  zone: ShippingZoneId | null;
  zoneLabel: string | null;
  zoneActive: boolean;
  weightGrams: number;
  options: ShippingOption[];
} {
  const zone = zoneForZip(zip);
  const grams = Number.isFinite(weightGrams) && weightGrams > 0 ? Math.round(weightGrams) : DEFAULT_WEIGHT_GRAMS;
  const options: ShippingOption[] = [];
  if (config.pickupEnabled) {
    options.push({
      id: 'pickup',
      label: SHIPPING_OPTION_LABELS.pickup,
      cents: 0,
      etaLabel: 'combinar pelo WhatsApp após o pedido',
      zone: null,
      zoneLabel: null,
    });
  }
  const zoneActive = !!zone && config.zones[zone].active;
  if (zone && zoneActive) {
    const z = config.zones[zone];
    const free = hasFreeShipping(config, subtotalCents);
    options.push(
      {
        id: 'standard',
        label: SHIPPING_OPTION_LABELS.standard,
        cents: shippingCentsFor(zone, 'standard', grams, config, subtotalCents),
        etaLabel: etaLabel(z.standardDays) + (free ? ' · frete grátis neste pedido' : ''),
        zone,
        zoneLabel: z.label,
        freeShipping: free,
      },
      {
        id: 'express',
        label: SHIPPING_OPTION_LABELS.express,
        cents: shippingCentsFor(zone, 'express', grams, config, subtotalCents),
        etaLabel: etaLabel(z.expressDays),
        zone,
        zoneLabel: z.label,
      },
    );
  }
  return {
    zone,
    zoneLabel: zone ? config.zones[zone].label : null,
    zoneActive,
    weightGrams: grams,
    options,
  };
}

/** "500 g" / "1,5 kg" para mostrar na tela. */
export function formatWeight(weightGrams: number): string {
  const grams = Number.isFinite(weightGrams) && weightGrams > 0 ? Math.round(weightGrams) : DEFAULT_WEIGHT_GRAMS;
  if (grams < 1000) return `${grams} g`;
  const kg = grams / 1000;
  return `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
}
