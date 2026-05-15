import { Module } from "@nestjs/common";

import { MonitoredProductsController } from "./monitored-products.controller";
import { MonitoredProductsService } from "./monitored-products.service";

@Module({
  controllers: [MonitoredProductsController],
  providers: [MonitoredProductsService],
  exports: [MonitoredProductsService],
})
export class MonitoredProductsModule {}
