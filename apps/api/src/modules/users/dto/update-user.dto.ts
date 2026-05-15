import { IsIn, IsOptional } from "class-validator";

export class UpdateUserDto {
  @IsOptional()
  @IsIn(["admin", "viewer"])
  role?: "admin" | "viewer";

  @IsOptional()
  @IsIn(["pending", "active", "disabled"])
  status?: "pending" | "active" | "disabled";
}
