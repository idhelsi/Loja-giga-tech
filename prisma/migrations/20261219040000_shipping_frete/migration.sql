-- Frete por tabela própria (src/lib/shipping.ts):
-- peso/dimensões no produto e snapshot do frete no pedido.
-- Produtos e pedidos antigos ganham os defaults (500 g / frete 0).
ALTER TABLE "Product"
ADD COLUMN "weightGrams" INTEGER NOT NULL DEFAULT 500,
ADD COLUMN "widthCm" INTEGER,
ADD COLUMN "heightCm" INTEGER,
ADD COLUMN "depthCm" INTEGER;

ALTER TABLE "Order"
ADD COLUMN "shippingCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "shippingMethod" TEXT,
ADD COLUMN "shippingZone" TEXT,
ADD COLUMN "shippingEta" TEXT,
ADD COLUMN "shippingWeightGrams" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "OrderItem"
ADD COLUMN "unitWeightGrams" INTEGER NOT NULL DEFAULT 500;
