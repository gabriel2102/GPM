import { Body, Controller, Get, Param, Post } from "@nestjs/common";

import { CreateMonitoringRunDto } from "./dto/create-monitoring-run.dto";
import { MonitoringRunsService } from "./monitoring-runs.service";

@Controller({ path: "monitoring-runs", version: "1" })
export class MonitoringRunsController {
  constructor(private readonly monitoringRunsService: MonitoringRunsService) {}

  @Get()
  findAll() {
    return this.monitoringRunsService.findAll();
  }

  @Post()
  create(@Body() payload: CreateMonitoringRunDto) {
    return this.monitoringRunsService.create(payload);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.monitoringRunsService.findOne(id);
  }

  @Get(":id/items")
  getItems(@Param("id") id: string) {
    return this.monitoringRunsService.getItems(id);
  }

  @Post(":id/retry-failed")
  retryFailed(@Param("id") id: string) {
    return this.monitoringRunsService.retryFailed(id);
  }
}
