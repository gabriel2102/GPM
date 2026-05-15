import { Module } from "@nestjs/common";

import { PriceSearchController } from "./price-search.controller";
import { PriceSearchService } from "./price-search.service";

@Module({
  controllers: [PriceSearchController],
  providers: [PriceSearchService],
  exports: [PriceSearchService],
})
export class PriceSearchModule {}
