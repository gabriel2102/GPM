import type { User } from "@prisma/client";

export type AuthUser = Pick<
  User,
  "id" | "email" | "name" | "picture" | "role" | "status"
>;

export interface GoogleOAuthProfile {
  googleSub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture: string | null;
  hd: string | null;
}
