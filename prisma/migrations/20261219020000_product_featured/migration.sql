ALTER TABLE "Product" ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false;

-- Destaque inicial do carrossel: 5 produtos ativos mais antigos.
UPDATE "Product" SET "featured" = true
WHERE "id" IN (
  SELECT "id" FROM "Product" WHERE "status" = 'ACTIVE'
  ORDER BY "createdAt" ASC LIMIT 5
);
