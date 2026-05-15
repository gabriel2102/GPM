import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { Profile, Strategy, VerifyCallback } from "passport-google-oauth20";

import type { GoogleOAuthProfile } from "../types/auth-user.type";

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor(private readonly config: ConfigService) {
    super({
      clientID: config.getOrThrow<string>("GOOGLE_CLIENT_ID"),
      clientSecret: config.getOrThrow<string>("GOOGLE_CLIENT_SECRET"),
      callbackURL: config.getOrThrow<string>("GOOGLE_CALLBACK_URL"),
      scope: ["email", "profile"],
    });
  }

  authorizationParams(): Record<string, string> {
    return {
      hd: this.config.get<string>("ALLOWED_HD", "grupi.cl"),
      prompt: "select_account",
    };
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): void {
    const email = profile.emails?.[0]?.value;
    if (!email) {
      done(new UnauthorizedException("no_email"), undefined);
      return;
    }

    const json = (profile as unknown as { _json?: Record<string, unknown> })
      ._json;
    const emailVerified =
      profile.emails?.[0]?.verified === true ||
      json?.email_verified === true ||
      json?.email_verified === "true";

    const normalized: GoogleOAuthProfile = {
      googleSub: profile.id,
      email,
      emailVerified: Boolean(emailVerified),
      name: profile.displayName ?? email,
      picture: profile.photos?.[0]?.value ?? null,
      hd: typeof json?.hd === "string" ? (json.hd as string) : null,
    };

    done(null, normalized);
  }
}
