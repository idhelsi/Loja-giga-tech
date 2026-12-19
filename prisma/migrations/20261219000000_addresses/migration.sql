CREATE TABLE "Address" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT 'Principal',
    "recipient" TEXT NOT NULL,
    "zip" TEXT NOT NULL,
    "street" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "complement" TEXT,
    "district" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Address_customerId_isDefault_idx" ON "Address"("customerId", "isDefault");
ALTER TABLE "Address" ADD CONSTRAINT "Address_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Order" ADD COLUMN "customerName" TEXT NOT NULL DEFAULT '',
ADD COLUMN "customerEmail" TEXT NOT NULL DEFAULT '',
ADD COLUMN "shipRecipient" TEXT, ADD COLUMN "shipZip" TEXT, ADD COLUMN "shipStreet" TEXT,
ADD COLUMN "shipNumber" TEXT, ADD COLUMN "shipComplement" TEXT, ADD COLUMN "shipDistrict" TEXT,
ADD COLUMN "shipCity" TEXT, ADD COLUMN "shipState" TEXT;
