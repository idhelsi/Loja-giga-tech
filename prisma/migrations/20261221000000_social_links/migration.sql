-- Redes sociais do rodapé (aba "Redes sociais" do admin): URLs na
-- linha única StoreConfig id='default'. Padrão: só o Instagram real
-- da loja; as demais redes começam vazias (ícone escondido).
-- Idempotente: rodar de novo não sobrescreve o ajuste feito pelo
-- Douglas (ADD COLUMN IF NOT EXISTS + INSERT ... ON CONFLICT DO
-- NOTHING), igual à migration do desconto Pix.
CREATE TABLE IF NOT EXISTS "StoreConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "pixDiscountPercent" INTEGER NOT NULL DEFAULT 0,
    "socialLinks" JSONB NOT NULL DEFAULT '{"instagram": "https://www.instagram.com/giga_techimport/"}'::jsonb,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreConfig_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "StoreConfig"
    ADD COLUMN IF NOT EXISTS "socialLinks" JSONB NOT NULL
    DEFAULT '{"instagram": "https://www.instagram.com/giga_techimport/"}'::jsonb;

INSERT INTO "StoreConfig" ("id", "pixDiscountPercent", "socialLinks")
VALUES ('default', 0, '{"instagram": "https://www.instagram.com/giga_techimport/"}'::jsonb)
ON CONFLICT ("id") DO NOTHING;
