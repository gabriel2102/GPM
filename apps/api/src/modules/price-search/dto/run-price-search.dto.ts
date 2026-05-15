import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsOptional, IsString } from "class-validator";

export class RunPriceSearchDto {
  @ApiPropertyOptional({
    type: [String],
    example: ["cstore_123", "cstore_456"],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  storeIds?: string[];
}
