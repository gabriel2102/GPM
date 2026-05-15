import { Module } from "@nestjs/common";

import { MonitoringRunsController } from "./monitoring-runs.controller";
import { MonitoringRunsService } from "./monitoring-runs.service";

@Module({
  controllers: [MonitoringRunsController],
  providers: [MonitoringRunsService],
  exports: [MonitoringRunsService],
})
export class MonitoringRunsModule {}
