import { Injectable } from "@nestjs/common";

import { AdaptersRegistry } from "../../adapters/adapters.registry";
import { successResponse } from "../../common/api-response";
import { PrismaService } from "../../config/prisma.service";

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adaptersRegistry: AdaptersRegistry,
  ) {}

  async status() {
    const db = await this.dbCheck();
    const adapters = await Promise.all(
      this.adaptersRegistry.getAll().map((adapter) => adapter.healthCheck()),
    );

    return successResponse({
      status: "ok",
      service: "grupi-price-monitor-api",
      timestamp: new Date().toISOString(),
      db: db ? "up" : "down",
      adapters,
    });
  }

  async readiness() {
    return successResponse({
      ready: await this.dbCheck(),
      timestamp: new Date().toISOString(),
    });
  }

  metrics() {
    return successResponse({
      uptimeHint: "Metrics endpoint placeholder",
      timestamp: new Date().toISOString(),
    });
  }

  private async dbCheck() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
