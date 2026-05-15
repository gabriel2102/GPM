import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";

import { successResponse } from "../../common/api-response";
import { PrismaService } from "../../config/prisma.service";
import type { AuthUser } from "../auth/types/auth-user.type";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        picture: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    });
    return successResponse(users);
  }

  async update(id: string, dto: UpdateUserDto, currentUser: AuthUser) {
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) {
      throw new NotFoundException("User not found");
    }

    if (target.id === currentUser.id && dto.role && dto.role !== "admin") {
      throw new ForbiddenException("self_demote_forbidden");
    }
    if (target.id === currentUser.id && dto.status && dto.status !== "active") {
      throw new ForbiddenException("self_deactivate_forbidden");
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.status ? { status: dto.status } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        picture: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return successResponse(updated);
  }
}
