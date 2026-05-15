import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
} from "class-validator";

export class CreateStoreDto {
  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsString()
  code!: string;

  @ApiProperty()
  @IsUrl()
  baseUrl!: string;

  @ApiPropertyOptional({ default: 300 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  requestDelayMs?: number;

  @ApiPropertyOptional({ default: 5 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  maxResults?: number;

  @ApiPropertyOptional({ default: 8000 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(100)
  timeoutMs?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
