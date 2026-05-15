import { IsBoolean, IsOptional, IsString } from "class-validator";

export class CreateSearchRuleDto {
  @IsString()
  supermarketId!: string;

  @IsString()
  searchTerm!: string;

  @IsOptional()
  @IsString()
  preferredBrand?: string;

  @IsOptional()
  @IsString()
  packagingHint?: string;

  @IsOptional()
  @IsString()
  skuHint?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
