import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";

import { successResponse } from "../../common/api-response";
import { PrismaService } from "../../config/prisma.service";
import { TrackedProductsListQueryDto } from "../../common/query.dto";
import {
  AssignStoreDto,
  UpdateTrackedProductStoreDto,
  CreateTrackedProductDto,
} from "./dto/create-tracked-product.dto";
import { UpdateTrackedProductDto } from "./dto/update-tracked-product.dto";

@Injectable()
export class TrackedProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTrackedProductDto) {
    const created = await this.prisma.trackedProduct.create({
      data: {
        internalName: dto.internalName,
        defaultQuery: dto.defaultQuery,
        isActive: dto.isActive ?? true,
      },
    });
    return successResponse(this.serializeTrackedProduct(created));
  }

  async findAll(query: TrackedProductsListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy =
      query.sortBy &&
      ["internalName", "createdAt", "updatedAt"].includes(query.sortBy)
        ? query.sortBy
        : "updatedAt";
    const sortOrder = query.sortOrder ?? "desc";
    const where: Prisma.TrackedProductWhereInput = {
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.storeId
        ? {
            stores: {
              some: {
                storeId: query.storeId,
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
    };

    const [items, total] = await Promise.all([
      this.prisma.trackedProduct.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [sortBy]: sortOrder }],
        include: {
          stores: {
            include: {
              store: true,
            },
            orderBy: { createdAt: "asc" },
          },
        },
      }),
      this.prisma.trackedProduct.count({ where }),
    ]);

    return successResponse(
      items.map((item) => this.serializeTrackedProduct(item)),
      {
        page,
        limit,
        total,
        sortBy,
        sortOrder,
        filters: {
          q: query.q,
          storeId: query.storeId,
          isActive: query.isActive,
        },
      },
    );
  }

  async findOne(id: string) {
    const item = await this.prisma.trackedProduct.findUnique({
      where: { id },
      include: {
        stores: {
          include: {
            store: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!item) {
      throw new NotFoundException("Tracked product not found");
    }

    return successResponse(this.serializeTrackedProduct(item));
  }

  async update(id: string, dto: UpdateTrackedProductDto) {
    await this.findOne(id);
    const updated = await this.prisma.trackedProduct.update({
      where: { id },
      data: {
        internalName: dto.internalName,
        defaultQuery: dto.defaultQuery,
        isActive: dto.isActive,
      },
    });
    return successResponse(this.serializeTrackedProduct(updated));
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.trackedProduct.delete({ where: { id } });
    return successResponse({ id, deleted: true });
  }

  async assignStore(trackedProductId: string, dto: AssignStoreDto) {
    await this.findOne(trackedProductId);
    const store = await this.prisma.store.findUnique({ where: { id: dto.storeId } });
    if (!store) {
      throw new NotFoundException("Store not found");
    }

    try {
      const assignment = await this.prisma.trackedProductStore.create({
        data: {
          trackedProductId,
          storeId: dto.storeId,
          isActive: dto.isActive ?? true,
        },
        include: { store: true },
      });
      return successResponse(this.serializeAssignment(assignment));
    } catch (error) {
      if (
        error instanceof PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Store already assigned to tracked product");
      }
      throw error;
    }
  }

  async listStores(trackedProductId: string) {
    await this.findOne(trackedProductId);
    const items = await this.prisma.trackedProductStore.findMany({
      where: { trackedProductId },
      include: { store: true },
      orderBy: { createdAt: "asc" },
    });
    return successResponse(items.map((item) => this.serializeAssignment(item)));
  }

  async updateStoreAssignment(
    trackedProductId: string,
    assignmentId: string,
    dto: UpdateTrackedProductStoreDto,
  ) {
    await this.ensureAssignment(trackedProductId, assignmentId);
    const updated = await this.prisma.trackedProductStore.update({
      where: { id: assignmentId },
      data: {
        isActive: dto.isActive,
      },
      include: { store: true },
    });
    return successResponse(this.serializeAssignment(updated));
  }

  async removeStoreAssignment(trackedProductId: string, assignmentId: string) {
    await this.ensureAssignment(trackedProductId, assignmentId);
    await this.prisma.trackedProductStore.delete({ where: { id: assignmentId } });
    return successResponse({ id: assignmentId, deleted: true });
  }

  private async ensureAssignment(trackedProductId: string, assignmentId: string) {
    const assignment = await this.prisma.trackedProductStore.findFirst({
      where: { id: assignmentId, trackedProductId },
    });

    if (!assignment) {
      throw new NotFoundException("Tracked product store assignment not found");
    }

    return assignment;
  }

  private serializeTrackedProduct(item: {
    id: string;
    internalName: string;
    defaultQuery: string;
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
    stores?: Array<{
      id: string;
      trackedProductId: string;
      storeId: string;
      isActive: boolean;
      createdAt?: Date;
      updatedAt?: Date;
      store?: {
        id: string;
        name: string;
        code: string;
        isActive: boolean;
      };
    }>;
  }) {
    return {
      id: item.id,
      internalName: item.internalName,
      defaultQuery: item.defaultQuery,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      stores: item.stores?.map((assignment) => this.serializeAssignment(assignment)),
    };
  }

  private serializeAssignment(item: {
    id: string;
    trackedProductId: string;
    storeId: string;
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
    store?: {
      id: string;
      name: string;
      code: string;
      isActive: boolean;
    };
  }) {
    return {
      id: item.id,
      trackedProductId: item.trackedProductId,
      storeId: item.storeId,
      isActive: item.isActive,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      store: item.store,
    };
  }
}
