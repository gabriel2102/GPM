import {
  Controller,
  ForbiddenException,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { CookieOptions, Request, Response } from "express";

import { successResponse } from "../../common/api-response";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./decorators/current-user.decorator";
import { Public } from "./decorators/public.decorator";
import { GoogleAuthGuard } from "./guards/google-auth.guard";
import type { AuthUser, GoogleOAuthProfile } from "./types/auth-user.type";

const ACCESS_COOKIE = "gpm_access";
const REFRESH_COOKIE = "gpm_refresh";
const REFRESH_COOKIE_PATH = "/api/v1/auth";

@ApiTags("auth")
@Controller({ path: "auth", version: "1" })
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Get("google")
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: "Inicia el flujo OAuth de Google" })
  start(): void {
    // GoogleAuthGuard redirige antes de llegar aquí.
  }

  @Public()
  @Get("google/callback")
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: "Callback OAuth de Google" })
  async callback(@Req() req: Request, @Res() res: Response): Promise<void> {
    const webUrl = this.config.getOrThrow<string>("WEB_URL");
    const profile = req.user as GoogleOAuthProfile | undefined;
    if (!profile) {
      return res.redirect(`${webUrl}/login?reason=unauthorized`);
    }

    try {
      const user = await this.auth.signInWithGoogle(profile);

      if (user.status === "pending") {
        return res.redirect(`${webUrl}/login?reason=pending`);
      }
      if (user.status === "disabled") {
        return res.redirect(`${webUrl}/login?reason=disabled`);
      }

      const tokens = await this.auth.issueTokens(user, {
        userAgent: req.headers["user-agent"],
        ip: req.ip,
      });

      this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken, tokens.refreshExpiresAt);
      return res.redirect(`${webUrl}/dashboard`);
    } catch (error) {
      const reason =
        error instanceof ForbiddenException
          ? (error.getResponse() as { message?: string }).message ??
            "unauthorized"
          : "unauthorized";
      return res.redirect(`${webUrl}/login?reason=${reason}`);
    }
  }

  @Public()
  @Post("refresh")
  @ApiOperation({ summary: "Rota el access token usando el refresh token" })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = this.readCookie(req, REFRESH_COOKIE);
    const tokens = await this.auth.rotateRefresh(refreshToken, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });
    this.setAuthCookies(
      res,
      tokens.accessToken,
      tokens.refreshToken,
      tokens.refreshExpiresAt,
    );
    return successResponse({ refreshed: true });
  }

  @Public()
  @Post("logout")
  @ApiOperation({ summary: "Cierra sesión y revoca el refresh token" })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.revokeRefresh(this.readCookie(req, REFRESH_COOKIE));
    this.clearAuthCookies(res);
    return successResponse({ loggedOut: true });
  }

  @Get("me")
  @ApiOperation({ summary: "Devuelve el usuario autenticado actual" })
  me(@CurrentUser() user: AuthUser) {
    return successResponse(user);
  }

  private readCookie(req: Request, name: string): string | undefined {
    const cookies = (req as Request & { cookies?: Record<string, string> })
      .cookies;
    return cookies?.[name];
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
    refreshExpiresAt: Date,
  ): void {
    const accessMaxAgeMs = this.parseTtlToMs(
      this.config.get<string>("JWT_ACCESS_TTL", "15m"),
    );

    res.cookie(ACCESS_COOKIE, accessToken, {
      ...this.baseCookieOptions(),
      path: "/",
      maxAge: accessMaxAgeMs,
    });

    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.baseCookieOptions(),
      path: REFRESH_COOKIE_PATH,
      expires: refreshExpiresAt,
    });
  }

  private clearAuthCookies(res: Response): void {
    res.clearCookie(ACCESS_COOKIE, {
      ...this.baseCookieOptions(),
      path: "/",
    });
    res.clearCookie(REFRESH_COOKIE, {
      ...this.baseCookieOptions(),
      path: REFRESH_COOKIE_PATH,
    });
  }

  private baseCookieOptions(): CookieOptions {
    const cookieDomain = this.config.get<string>("COOKIE_DOMAIN");
    const isProd = process.env.NODE_ENV === "production";
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    };
  }

  private parseTtlToMs(ttl: string): number {
    const match = /^(\d+)([smhd]?)$/i.exec(ttl.trim());
    if (!match) {
      return 15 * 60 * 1000;
    }
    const value = Number(match[1]);
    const unit = (match[2] || "s").toLowerCase();
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return value * (multipliers[unit] ?? 1000);
  }
}
