import { Injectable } from "@nestjs/common";

import { successResponse } from "../../common/api-response";
import { TrackedProductsListQueryDto } from "../../common/query.dto";
import { decimalToNumber } from "../../common/serializers";
import { PrismaService } from "../../config/prisma.service";

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getConsolidatedDashboard(query: TrackedProductsListQueryDto) {
    const [stores, products, lastRun] = await Promise.all([
      this.prisma.store.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.trackedProduct.findMany({
        where: {
          ...(query.isActive !== undefined ? { isActive: query.isActive } : { isActive: true }),
          ...(query.storeId
            ? {
                stores: {
                  some: {
                    storeId: query.storeId,
                    isActive: true,
                  },
                },
              }
            : {}),
          ...(query.q
            ? {
                OR: [
                  { internalName: { contains: query.q, mode: "insensitive" } },
                  { defaultQuery: { contains: query.q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          stores: {
            where: { isActive: true, store: { isActive: true } },
            include: { store: true },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { internalName: "asc" },
      }),
      this.prisma.priceSearchRun.findFirst({
        orderBy: { startedAt: "desc" },
      }),
    ]);

    const rows = await Promise.all(
      products.map(async (product: (typeof products)[number]) => {
        const storesWithResults = await Promise.all(
          product.stores.map(async (assignment: (typeof product.stores)[number]) => {
            const latestResult = await this.prisma.priceResult.findFirst({
              where: {
                trackedProductId: product.id,
                storeId: assignment.storeId,
                searchedAt: {
                  gte: assignment.updatedAt,
                },
              },
              orderBy: { searchedAt: "desc" },
            });

            return {
              storeId: assignment.store.id,
              storeCode: assignment.store.code,
              storeName: assignment.store.name,
              latestResult: latestResult
                ? {
                    id: latestResult.id,
                    foundName: latestResult.foundName,
                    officialUrl: latestResult.officialUrl,
                    normalPrice: decimalToNumber(latestResult.normalPrice),
                    promoPrice: decimalToNumber(latestResult.promoPrice),
                    unitPriceText: latestResult.unitPriceText,
                    availability: latestResult.availability,
                    searchedAt: latestResult.searchedAt,
                  }
                : null,
            };
          }),
        );

        const priceCandidates = storesWithResults
          .flatMap((item) => [
            item.latestResult?.promoPrice,
            item.latestResult?.normalPrice,
          ])
          .filter((value): value is number => value !== null && value !== undefined);

        return {
          trackedProductId: product.id,
          internalName: product.internalName,
          defaultQuery: product.defaultQuery,
          bestCurrentPrice:
            priceCandidates.length > 0 ? Math.min(...priceCandidates) : null,
          stores: storesWithResults,
        };
      }),
    );

    const sortBy =
      query.sortBy &&
      ["internalName", "bestCurrentPrice"].includes(query.sortBy)
        ? query.sortBy
        : "internalName";
    const sortOrder = query.sortOrder ?? "asc";
    const sortedRows = [...rows].sort((a, b) => {
      const left =
        sortBy === "bestCurrentPrice"
          ? a.bestCurrentPrice ?? Number.MAX_SAFE_INTEGER
          : a.internalName;
      const right =
        sortBy === "bestCurrentPrice"
          ? b.bestCurrentPrice ?? Number.MAX_SAFE_INTEGER
          : b.internalName;

      if (typeof left === "string" && typeof right === "string") {
        return sortOrder === "asc"
          ? left.localeCompare(right)
          : right.localeCompare(left);
      }

      return sortOrder === "asc"
        ? Number(left) - Number(right)
        : Number(right) - Number(left);
    });

    return successResponse({
      summary: {
        activeStores: stores.length,
        activeTrackedProducts: products.length,
        lastRunAt: lastRun?.finishedAt ?? lastRun?.startedAt ?? null,
      },
      stores,
      rows: sortedRows,
    }, {
      sortBy,
      sortOrder,
      filters: {
        q: query.q,
        storeId: query.storeId,
        isActive: query.isActive,
      },
    });
  }
}
