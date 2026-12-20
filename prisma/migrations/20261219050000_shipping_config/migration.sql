-- Configuração do frete por tabela própria, editável na aba "Entrega"
-- do admin. Linha única id='default' com os valores iniciais aprovados
-- em 2026-12-19; o INSERT ... ON CONFLICT DO NOTHING garante que rodar
-- de novo (ou seed) nunca sobrescreve ajustes feitos pelo Douglas.
CREATE TABLE IF NOT EXISTS "ShippingConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "pickupEnabled" BOOLEAN NOT NULL DEFAULT true,
    "freeShippingAboveCents" INTEGER NOT NULL DEFAULT 0,
    "expressPercent" INTEGER NOT NULL DEFAULT 80,
    "zones" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShippingConfig_pkey" PRIMARY KEY ("id")
);

INSERT INTO "ShippingConfig" ("id", "pickupEnabled", "freeShippingAboveCents", "expressPercent", "zones")
VALUES (
    'default',
    true,
    0,
    80,
    '{
      "boa_vista":   {"label": "Boa Vista/RR",       "baseCents": 1000, "extraKgCents": 300,  "standardDays": [1, 2],  "expressDays": [0, 1], "active": true},
      "interior_rr": {"label": "Interior de Roraima", "baseCents": 2500, "extraKgCents": 800,  "standardDays": [3, 7],  "expressDays": [2, 4], "active": true},
      "norte":       {"label": "Região Norte",        "baseCents": 3500, "extraKgCents": 1200, "standardDays": [5, 10], "expressDays": [3, 7], "active": true},
      "brasil":      {"label": "Resto do Brasil",     "baseCents": 4500, "extraKgCents": 1500, "standardDays": [7, 15], "expressDays": [4, 9], "active": true}
    }'::jsonb
)
ON CONFLICT ("id") DO NOTHING;
