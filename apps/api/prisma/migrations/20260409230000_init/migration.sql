CREATE TYPE "PriceSearchRunStatus" AS ENUM ('pending', 'running', 'completed', 'failed', 'partial');
CREATE TYPE "AvailabilityStatus" AS ENUM ('available', 'unavailable', 'unknown');

CREATE TABLE "stores" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "baseUrl" TEXT NOT NULL,
  "searchStrategy" TEXT NOT NULL,
  "integrationType" TEXT NOT NULL,
  "requestDelayMs" INTEGER NOT NULL DEFAULT 300,
  "maxResults" INTEGER NOT NULL DEFAULT 5,
  "timeoutMs" INTEGER NOT NULL DEFAULT 8000,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "configJson" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tracked_products" (
  "id" TEXT NOT NULL,
  "internalName" TEXT NOT NULL,
  "brand" TEXT,
  "category" TEXT,
  "formatText" TEXT,
  "sizeValue" DECIMAL(10,2),
  "sizeUnit" TEXT,
  "barcode" TEXT,
  "defaultQuery" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tracked_products_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tracked_product_stores" (
  "id" TEXT NOT NULL,
  "tracked_product_id" TEXT NOT NULL,
  "store_id" TEXT NOT NULL,
  "customQuery" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tracked_product_stores_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "price_search_runs" (
  "id" TEXT NOT NULL,
  "tracked_product_id" TEXT NOT NULL,
  "status" "PriceSearchRunStatus" NOT NULL DEFAULT 'pending',
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finishedAt" TIMESTAMP(3),
  "summaryJson" JSONB,
  CONSTRAINT "price_search_runs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "price_results" (
  "id" TEXT NOT NULL,
  "tracked_product_id" TEXT NOT NULL,
  "store_id" TEXT NOT NULL,
  "price_search_run_id" TEXT,
  "foundName" TEXT NOT NULL,
  "officialUrl" TEXT NOT NULL,
  "normalPrice" DECIMAL(10,2),
  "promoPrice" DECIMAL(10,2),
  "unitPriceText" TEXT,
  "availability" "AvailabilityStatus" NOT NULL DEFAULT 'unknown',
  "rawPayload" JSONB,
  "searchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "price_results_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "stores_code_key" ON "stores"("code");
CREATE INDEX "stores_isActive_code_idx" ON "stores"("isActive", "code");
CREATE UNIQUE INDEX "tracked_products_barcode_key" ON "tracked_products"("barcode");
CREATE INDEX "tracked_products_isActive_category_idx" ON "tracked_products"("isActive", "category");
CREATE INDEX "tracked_products_internalName_idx" ON "tracked_products"("internalName");
CREATE UNIQUE INDEX "tracked_product_stores_tracked_product_id_store_id_key" ON "tracked_product_stores"("tracked_product_id", "store_id");
CREATE INDEX "tracked_product_stores_store_id_isActive_idx" ON "tracked_product_stores"("store_id", "isActive");
CREATE INDEX "tracked_product_stores_tracked_product_id_isActive_idx" ON "tracked_product_stores"("tracked_product_id", "isActive");
CREATE INDEX "price_search_runs_tracked_product_id_startedAt_idx" ON "price_search_runs"("tracked_product_id", "startedAt" DESC);
CREATE INDEX "price_search_runs_status_idx" ON "price_search_runs"("status");
CREATE INDEX "price_results_tracked_product_id_searchedAt_idx" ON "price_results"("tracked_product_id", "searchedAt" DESC);
CREATE INDEX "price_results_store_id_searchedAt_idx" ON "price_results"("store_id", "searchedAt" DESC);
CREATE INDEX "price_results_price_search_run_id_idx" ON "price_results"("price_search_run_id");

ALTER TABLE "tracked_product_stores"
ADD CONSTRAINT "tracked_product_stores_tracked_product_id_fkey"
FOREIGN KEY ("tracked_product_id") REFERENCES "tracked_products"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "tracked_product_stores"
ADD CONSTRAINT "tracked_product_stores_store_id_fkey"
FOREIGN KEY ("store_id") REFERENCES "stores"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "price_search_runs"
ADD CONSTRAINT "price_search_runs_tracked_product_id_fkey"
FOREIGN KEY ("tracked_product_id") REFERENCES "tracked_products"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "price_results"
ADD CONSTRAINT "price_results_tracked_product_id_fkey"
FOREIGN KEY ("tracked_product_id") REFERENCES "tracked_products"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "price_results"
ADD CONSTRAINT "price_results_store_id_fkey"
FOREIGN KEY ("store_id") REFERENCES "stores"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "price_results"
ADD CONSTRAINT "price_results_price_search_run_id_fkey"
FOREIGN KEY ("price_search_run_id") REFERENCES "price_search_runs"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
