-- Desconto Pix configurável (aba "Pagamento" do admin): linha única
-- StoreConfig id='default' com o % (0 = desligado) e snapshot no pedido
-- (Order.pixDiscountPercent; o valor em centavos já existia em
-- Order.discountCents). Idempotente: rodar de novo não sobrescreve o
-- ajuste feito pelo Douglas (INSERT ... ON CONFLICT DO NOTHING).
CREATE TABLE IF NOT EXISTS "StoreConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "pixDiscountPercent" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoreConfig_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "pixDiscountPercent" INTEGER NOT NULL DEFAULT 0;

INSERT INTO "StoreConfig" ("id", "pixDiscountPercent")
VALUES ('default', 0)
ON CONFLICT ("id") DO NOTHING;
