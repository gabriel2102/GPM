import { IsArray, IsOptional, IsString } from "class-validator";

export class CreateMonitoredProductDto {
  @IsString()
  name!: string;

  @IsString()
  brand!: string;

  @IsString()
  category!: string;

  @IsString()
  referenceUnit!: string;

  @IsArray()
  targetKeywords!: string[];

  @IsOptional()
  @IsString()
  notes?: string;
}
