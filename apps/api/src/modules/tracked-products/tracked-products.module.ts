import { Module } from "@nestjs/common";

import { PriceResultsModule } from "../price-results/price-results.module";
import { PriceSearchModule } from "../price-search/price-search.module";
import { TrackedProductsController } from "./tracked-products.controller";
import { TrackedProductsService } from "./tracked-products.service";

@Module({
  imports: [PriceSearchModule, PriceResultsModule],
  controllers: [TrackedProductsController],
  providers: [TrackedProductsService],
  exports: [TrackedProductsService],
})
export class TrackedProductsModule {}
