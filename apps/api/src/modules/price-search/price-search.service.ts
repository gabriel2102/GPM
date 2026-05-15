import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Prisma,
} from "@prisma/client";

import { AdaptersRegistry } from "../../adapters/adapters.registry";
import { successResponse } from "../../common/api-response";
import { toNullableDecimal } from "../../common/prisma.helpers";
import { PrismaService } from "../../config/prisma.service";
import { RunPriceSearchDto } from "./dto/run-price-search.dto";
import { SearchManyDto } from "./dto/search-many.dto";

@Injectable()
export class PriceSearchService {
  private readonly logger = new Logger(PriceSearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly adaptersRegistry: AdaptersRegistry,
  ) {}

  async runManualSearch(trackedProductId: string, dto: RunPriceSearchDto) {
    const trackedProduct = await this.prisma.trackedProduct.findUnique({
      where: { id: trackedProductId },
      include: {
        stores: {
          where: {
            isActive: true,
            store: { isActive: true },
            ...(dto.storeIds?.length ? { storeId: { in: dto.storeIds } } : {}),
          },
          include: { store: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!trackedProduct) {
      throw new NotFoundException("Tracked product not found");
    }

    if (trackedProduct.stores.length === 0) {
      throw new NotFoundException(
        "Tracked product has no active store assignments to search",
      );
    }

    const run = await this.prisma.priceSearchRun.create({
      data: {
        trackedProductId,
        status: "running",
      },
    });

    const summary: Array<Record<string, unknown>> = [];

    try {
      for (const assignment of trackedProduct.stores) {
        const adapter = this.adaptersRegistry.getByCode(assignment.store.code);

        if (!adapter) {
          summary.push({
            storeId: assignment.storeId,
            status: "failed",
            error: `No adapter registered for code ${assignment.store.code}`,
          });
          continue;
        }

        try {
          const results = await adapter.search({
            trackedProductId,
            storeId: assignment.storeId,
            storeCode: assignment.store.code,
            storeName: assignment.store.name,
            storeBaseUrl: assignment.store.baseUrl,
            searchTerm: trackedProduct.defaultQuery,
            productContext: {
              internalName: trackedProduct.internalName,
            },
            requestDelayMs: assignment.store.requestDelayMs,
            maxResults: assignment.store.maxResults,
            timeoutMs: assignment.store.timeoutMs,
            config:
              assignment.store.configJson &&
              typeof assignment.store.configJson === "object"
                ? (assignment.store.configJson as Record<string, unknown>)
                : null,
          });

          const result = results[0];
          if (!result) {
            summary.push({ storeId: assignment.storeId, status: "empty" });
            continue;
          }

          const created = await this.prisma.priceResult.create({
            data: {
              trackedProductId,
              storeId: assignment.storeId,
              priceSearchRunId: run.id,
              foundName: result.matchedName,
              officialUrl: result.productUrl,
              normalPrice: toNullableDecimal(result.normalPrice),
              promoPrice: toNullableDecimal(result.promoPrice),
              unitPriceText: result.unitPriceText ?? null,
              availability: result.availability,
              rawPayload:
                result.rawPayload === undefined
                  ? undefined
                  : (result.rawPayload as Prisma.JsonObject),
            },
          });

          summary.push({
            storeId: assignment.storeId,
            status: "completed",
            resultId: created.id,
          });
        } catch (error) {
          this.logger.error(
            `Adapter ${assignment.store.code} failed for trackedProduct=${trackedProductId}`,
            error instanceof Error ? error.stack : undefined,
          );
          summary.push({
            storeId: assignment.storeId,
            status: "failed",
            error: error instanceof Error ? error.message : "Unknown adapter error",
            adapterCode: assignment.store.code,
          });
        }
      }

      const successCount = summary.filter(
        (item) => item.status === "completed",
      ).length;
      const failedCount = summary.filter((item) => item.status === "failed").length;
      const finalStatus =
        failedCount === 0
          ? "completed"
          : successCount === 0
            ? "failed"
            : "partial";

      const completedRun = await this.prisma.priceSearchRun.update({
        where: { id: run.id },
        data: {
          status: finalStatus,
          finishedAt: new Date(),
          summaryJson: {
            searchedStores: summary.length,
            successCount,
            failedCount,
            summary,
          } as unknown as Prisma.InputJsonValue,
        },
        include: {
          trackedProduct: true,
          priceResults: {
            include: { store: true },
            orderBy: { searchedAt: "desc" },
          },
        },
      });
      return successResponse(completedRun);
    } catch (error) {
      await this.prisma.priceSearchRun.update({
        where: { id: run.id },
        data: {
          status: "failed",
          finishedAt: new Date(),
          summaryJson: {
            summary,
            error: error instanceof Error ? error.message : "Unknown search error",
          } as unknown as Prisma.InputJsonValue,
        },
      });

      throw new InternalServerErrorException("Failed to execute price search");
    }
  }

  async findRun(id: string) {
    const run = await this.prisma.priceSearchRun.findUnique({
      where: { id },
      include: {
        trackedProduct: true,
        priceResults: {
          include: { store: true },
          orderBy: { searchedAt: "desc" },
        },
      },
    });

    if (!run) {
      throw new NotFoundException("Price search run not found");
    }

    return successResponse(run);
  }

  async runMany(dto: SearchManyDto) {
    const runs = [];

    for (const trackedProductId of dto.trackedProductIds) {
      const run = await this.runManualSearch(trackedProductId, {
        storeIds: dto.storeIds,
      });
      runs.push(run.data);
    }

    return successResponse(runs, {
      total: runs.length,
    });
  }
}
