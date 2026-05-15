-- AlterTable
ALTER TABLE "stores" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "tracked_product_stores" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "tracked_products" ALTER COLUMN "updatedAt" DROP DEFAULT;
