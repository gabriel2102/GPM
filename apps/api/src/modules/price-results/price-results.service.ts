import { Injectable, NotFoundException } from "@nestjs/common";

import { successResponse } from "../../common/api-response";
import { PriceResultsQueryDto } from "../../common/query.dto";
import { decimalToNumber } from "../../common/serializers";
import { PrismaService } from "../../config/prisma.service";

@Injectable()
export class PriceResultsService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentByProduct(
    trackedProductId: string,
    query: PriceResultsQueryDto,
  ) {
    const trackedProduct = await this.prisma.trackedProduct.findUnique({
      where: { id: trackedProductId },
      include: {
        stores: {
          include: { store: true },
          where: { isActive: true, store: { isActive: true } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!trackedProduct) {
      throw new NotFoundException("Tracked product not found");
    }

    const items = await Promise.all(
      trackedProduct.stores.map(async (assignment: (typeof trackedProduct.stores)[number]) => ({
        store: assignment.store,
        assignment,
        latestResult: await this.prisma.priceResult.findFirst({
          where: {
            trackedProductId,
            storeId: assignment.storeId,
            searchedAt: {
              gte: assignment.updatedAt,
            },
          },
          include: {
            priceSearchRun: true,
          },
          orderBy: { searchedAt: "desc" },
        }),
      })),
    );

    const filteredItems = query.storeId
      ? items.filter((item) => item.store.id === query.storeId)
      : items;
    const sortBy =
      query.sortBy &&
      ["searchedAt", "normalPrice", "promoPrice"].includes(query.sortBy)
        ? query.sortBy
        : "searchedAt";
    const sortOrder = query.sortOrder ?? "desc";

    const sortedItems = [...filteredItems].sort((a, b) => {
      const left =
        sortBy === "searchedAt"
          ? new Date(a.latestResult?.searchedAt ?? 0).getTime()
          : sortBy === "normalPrice"
            ? decimalToNumber(a.latestResult?.normalPrice) ?? -1
            : decimalToNumber(a.latestResult?.promoPrice) ?? -1;
      const right =
        sortBy === "searchedAt"
          ? new Date(b.latestResult?.searchedAt ?? 0).getTime()
          : sortBy === "normalPrice"
            ? decimalToNumber(b.latestResult?.normalPrice) ?? -1
            : decimalToNumber(b.latestResult?.promoPrice) ?? -1;

      return sortOrder === "asc" ? left - right : right - left;
    });

    return successResponse({
      trackedProduct,
      items: sortedItems.map((item) => ({
        store: item.store,
        assignment: item.assignment,
        latestResult: item.latestResult
          ? {
              ...item.latestResult,
              normalPrice: decimalToNumber(item.latestResult.normalPrice),
              promoPrice: decimalToNumber(item.latestResult.promoPrice),
            }
          : null,
      })),
    }, {
      sortBy,
      sortOrder,
      filters: { storeId: query.storeId },
    });
  }

  async getHistoryByProduct(
    trackedProductId: string,
    query: PriceResultsQueryDto,
  ) {
    const trackedProduct = await this.prisma.trackedProduct.findUnique({
      where: { id: trackedProductId },
    });

    if (!trackedProduct) {
      throw new NotFoundException("Tracked product not found");
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy =
      query.sortBy &&
      ["searchedAt", "normalPrice", "promoPrice"].includes(query.sortBy)
        ? query.sortBy
        : "searchedAt";
    const sortOrder = query.sortOrder ?? "desc";
    const where = {
      trackedProductId,
      ...(query.storeId ? { storeId: query.storeId } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.priceResult.findMany({
        where,
        skip,
        take: limit,
        include: {
          store: true,
          priceSearchRun: true,
        },
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.priceResult.count({ where }),
    ]);

    return successResponse({
      trackedProduct,
      items: items.map((item) => ({
        ...item,
        normalPrice: decimalToNumber(item.normalPrice),
        promoPrice: decimalToNumber(item.promoPrice),
      })),
    }, {
      page,
      limit,
      total,
      sortBy,
      sortOrder,
      filters: { storeId: query.storeId },
    });
  }
}
