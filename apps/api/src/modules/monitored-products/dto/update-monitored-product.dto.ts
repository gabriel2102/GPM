import { IsArray, IsBoolean, IsOptional, IsString } from "class-validator";

export class UpdateMonitoredProductDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  referenceUnit?: string;

  @IsOptional()
  @IsArray()
  targetKeywords?: string[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
