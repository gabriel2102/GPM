import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsOptional, IsString } from "class-validator";

export class SearchManyDto {
  @ApiProperty({
    type: [String],
    example: ["cprod_123", "cprod_456"],
  })
  @IsArray()
  @IsString({ each: true })
  trackedProductIds!: string[];

  @ApiPropertyOptional({
    type: [String],
    example: ["cstore_123", "cstore_456"],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  storeIds?: string[];
}
