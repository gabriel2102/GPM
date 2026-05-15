-- stores: drop unused adapter-config columns
ALTER TABLE "stores" DROP COLUMN "searchStrategy";
ALTER TABLE "stores" DROP COLUMN "integrationType";

-- tracked_products: drop unused descriptive columns
DROP INDEX IF EXISTS "tracked_products_barcode_key";
DROP INDEX IF EXISTS "tracked_products_isActive_category_idx";

ALTER TABLE "tracked_products" DROP COLUMN "brand";
ALTER TABLE "tracked_products" DROP COLUMN "category";
ALTER TABLE "tracked_products" DROP COLUMN "formatText";
ALTER TABLE "tracked_products" DROP COLUMN "sizeValue";
ALTER TABLE "tracked_products" DROP COLUMN "sizeUnit";
ALTER TABLE "tracked_products" DROP COLUMN "barcode";

CREATE INDEX "tracked_products_isActive_idx" ON "tracked_products" ("isActive");

-- tracked_product_stores: drop per-store query override
ALTER TABLE "tracked_product_stores" DROP COLUMN "customQuery";
