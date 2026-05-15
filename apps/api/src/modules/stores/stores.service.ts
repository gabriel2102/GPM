import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";

import { successResponse } from "../../common/api-response";
import { PrismaService } from "../../config/prisma.service";
import { StoreListQueryDto } from "../../common/query.dto";
import { CreateStoreDto } from "./dto/create-store.dto";
import { UpdateStoreDto } from "./dto/update-store.dto";

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateStoreDto) {
    try {
      const created = await this.prisma.store.create({
        data: {
          ...dto,
          requestDelayMs: dto.requestDelayMs ?? 300,
          maxResults: dto.maxResults ?? 5,
          timeoutMs: dto.timeoutMs ?? 8000,
          isActive: dto.isActive ?? true,
        },
      });
      return successResponse(created);
    } catch (error) {
      this.handleUniqueCode(error);
      throw error;
    }
  }

  async findAll(query: StoreListQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const sortBy =
      query.sortBy && ["name", "createdAt", "updatedAt"].includes(query.sortBy)
        ? query.sortBy
        : "name";
    const sortOrder = query.sortOrder ?? "asc";
    const where: Prisma.StoreWhereInput = {
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.code
        ? { code: { contains: query.code, mode: "insensitive" } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" } },
              { code: { contains: query.q, mode: "insensitive" } },
              { baseUrl: { contains: query.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.store.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ [sortBy]: sortOrder }],
      }),
      this.prisma.store.count({ where }),
    ]);

    return successResponse(items, {
      page,
      limit,
      total,
      sortBy,
      sortOrder,
      filters: {
        q: query.q,
        code: query.code,
        isActive: query.isActive,
      },
    });
  }

  async findOne(id: string) {
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) {
      throw new NotFoundException("Store not found");
    }
    return successResponse(store);
  }

  async update(id: string, dto: UpdateStoreDto) {
    await this.findOne(id);
    try {
      const updated = await this.prisma.store.update({
        where: { id },
        data: { ...dto },
      });
      return successResponse(updated);
    } catch (error) {
      this.handleUniqueCode(error);
      throw error;
    }
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.store.delete({ where: { id } });
    return successResponse({ id, deleted: true });
  }

  private handleUniqueCode(error: unknown) {
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ConflictException("Store code already exists");
    }
  }
}
