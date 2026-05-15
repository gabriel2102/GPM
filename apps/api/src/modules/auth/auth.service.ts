import { createHash, randomBytes } from "crypto";

import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { User } from "@prisma/client";

import { PrismaService } from "../../config/prisma.service";
import type { GoogleOAuthProfile } from "./types/auth-user.type";

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface SessionContext {
  userAgent?: string;
  ip?: string;
}

@Injectable()
export class AuthService {
  private readonly allowedHd: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlDays: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    this.allowedHd = this.config.get<string>("ALLOWED_HD", "grupi.cl");
    this.accessTtlSeconds = parseTtlToSeconds(
      this.config.get<string>("JWT_ACCESS_TTL", "15m"),
    );
    this.refreshTtlDays = Number(
      this.config.get<string>("JWT_REFRESH_TTL_DAYS", "7"),
    );
  }

  async signInWithGoogle(profile: GoogleOAuthProfile): Promise<User> {
    if (profile.hd !== this.allowedHd) {
      throw new ForbiddenException("not_workspace");
    }
    if (!profile.emailVerified) {
      throw new ForbiddenException("email_not_verified");
    }

    const existing = await this.prisma.user.findUnique({
      where: { googleSub: profile.googleSub },
    });

    if (existing) {
      if (existing.status === "disabled") {
        throw new ForbiddenException("disabled");
      }
      return this.prisma.user.update({
        where: { id: existing.id },
        data: {
          email: profile.email,
          name: profile.name,
          picture: profile.picture,
          lastLoginAt: new Date(),
        },
      });
    }

    const userCount = await this.prisma.user.count();
    const isFirst = userCount === 0;

    return this.prisma.user.create({
      data: {
        email: profile.email,
        googleSub: profile.googleSub,
        name: profile.name,
        picture: profile.picture,
        role: isFirst ? "admin" : "viewer",
        status: isFirst ? "active" : "pending",
        lastLoginAt: new Date(),
      },
    });
  }

  async issueTokens(
    user: User,
    context: SessionContext = {},
  ): Promise<IssuedTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: this.accessTtlSeconds },
    );

    const refreshToken = randomBytes(32).toString("hex");
    const tokenHash = this.hashToken(refreshToken);
    const refreshExpiresAt = new Date(
      Date.now() + this.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: refreshExpiresAt,
        userAgent: context.userAgent ?? null,
        ip: context.ip ?? null,
      },
    });

    return { accessToken, refreshToken, refreshExpiresAt };
  }

  async rotateRefresh(
    rawToken: string | undefined,
    context: SessionContext = {},
  ): Promise<IssuedTokens> {
    if (!rawToken) {
      throw new UnauthorizedException("missing_refresh");
    }
    const tokenHash = this.hashToken(rawToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored) {
      throw new UnauthorizedException("invalid_refresh");
    }

    if (stored.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("refresh_reused");
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException("expired_refresh");
    }

    if (stored.user.status !== "active") {
      throw new ForbiddenException(stored.user.status);
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(stored.user, context);
  }

  async revokeRefresh(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }
    const tokenHash = this.hashToken(rawToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }
}

function parseTtlToSeconds(ttl: string): number {
  const match = /^(\d+)([smhd]?)$/i.exec(ttl.trim());
  if (!match) {
    return 15 * 60;
  }
  const value = Number(match[1]);
  const unit = (match[2] || "s").toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60,
  };
  return value * (multipliers[unit] ?? 1);
}
