import { Injectable, NotFoundException } from "@nestjs/common";

import { AdaptersRegistry } from "../../adapters/adapters.registry";
import {
  mockProducts,
  mockRuns,
  mockSupermarkets,
} from "../../common/mock-data";
import { CreateMonitoringRunDto } from "./dto/create-monitoring-run.dto";

@Injectable()
export class MonitoringRunsService {
  private runs = [...mockRuns];

  constructor(private readonly adaptersRegistry: AdaptersRegistry) {}

  findAll() {
    return { items: this.runs };
  }

  findOne(id: string) {
    const run = this.runs.find((item) => item.id === id);
    if (!run) {
      throw new NotFoundException("Monitoring run not found");
    }
    return run;
  }

  create(payload: CreateMonitoringRunDto) {
    const productIds = payload.monitoredProductIds ?? mockProducts.map((item) => item.id);
    const supermarketIds =
      payload.supermarketIds ?? mockSupermarkets.filter((item) => item.isActive).map((item) => item.id);

    const run = {
      id: `run_${Date.now()}`,
      triggerType: "manual" as const,
      status: "completed" as const,
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      createdByUserName: "Equipo Grupi",
      itemCount: productIds.length * supermarketIds.length,
    };

    this.runs = [run, ...this.runs];
    return run;
  }

  getItems(id: string) {
    this.findOne(id);
    return mockProducts.flatMap((product) =>
      mockSupermarkets.map((supermarket) => ({
        id: `${id}_${product.id}_${supermarket.id}`,
        runId: id,
        monitoredProductId: product.id,
        monitoredProductName: product.name,
        supermarketId: supermarket.id,
        supermarketName: supermarket.name,
        status: "completed",
        adapterAvailable: Boolean(this.adaptersRegistry.getByCode(supermarket.code)),
      })),
    );
  }

  retryFailed(id: string) {
    this.findOne(id);
    return {
      success: true,
      retriedRunId: `retry_${id}`,
    };
  }
}
