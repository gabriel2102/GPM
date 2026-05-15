import { Module } from "@nestjs/common";

import { PriceResultsController } from "./price-results.controller";
import { PriceResultsService } from "./price-results.service";

@Module({
  controllers: [PriceResultsController],
  providers: [PriceResultsService],
  exports: [PriceResultsService],
})
export class PriceResultsModule {}
