import { IsInt, IsObject, IsOptional, IsString } from "class-validator";

export class UpdateSupermarketConfigDto {
  @IsInt()
  requestTimeoutMs!: number;

  @IsString()
  searchStrategy!: string;

  @IsInt()
  rateLimitMs!: number;

  @IsOptional()
  @IsObject()
  headersJson?: Record<string, string>;
}
