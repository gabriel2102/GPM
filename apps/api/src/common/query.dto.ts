import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

const boolTransform = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value === "boolean") {
    return value;
  }

  return String(value).toLowerCase() === "true";
};

export class ListQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @ApiPropertyOptional({ example: "coca cola" })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(boolTransform)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: "updatedAt", enum: ["createdAt", "updatedAt", "name", "internalName", "bestCurrentPrice", "searchedAt", "normalPrice", "promoPrice"] })
  @IsOptional()
  @IsString()
  sortBy?: string;

  @ApiPropertyOptional({ example: "desc", enum: ["asc", "desc"] })
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder?: "asc" | "desc" = "desc";
}

export class StoreListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ example: "lider" })
  @IsOptional()
  @IsString()
  code?: string;
}

export class TrackedProductsListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ example: "cstore_123" })
  @IsOptional()
  @IsString()
  storeId?: string;
}

export class PriceResultsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ example: "cstore_123" })
  @IsOptional()
  @IsString()
  storeId?: string;
}
