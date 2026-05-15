import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class ResponseMetaDto {
  @ApiPropertyOptional({ example: 1 })
  page?: number;

  @ApiPropertyOptional({ example: 20 })
  limit?: number;

  @ApiPropertyOptional({ example: 48 })
  total?: number;

  @ApiPropertyOptional({ example: "updatedAt" })
  sortBy?: string;

  @ApiPropertyOptional({ example: "desc" })
  sortOrder?: "asc" | "desc";

  @ApiPropertyOptional({
    example: { q: "coca cola", isActive: true, storeId: "cstore_123" },
  })
  filters?: Record<string, unknown>;
}

export class SuccessEnvelopeDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty()
  data!: unknown;

  @ApiPropertyOptional({ type: ResponseMetaDto })
  meta?: ResponseMetaDto;
}

export class ErrorDetailDto {
  @ApiProperty({ example: 400 })
  code!: number;

  @ApiProperty({
    example: "Validation failed",
    oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
  })
  message!: string | string[];

  @ApiPropertyOptional({
    example: ["limit must not be less than 1"],
  })
  details?: unknown;
}

export class ErrorEnvelopeDto {
  @ApiProperty({ example: false })
  success!: false;

  @ApiProperty({ type: ErrorDetailDto })
  error!: ErrorDetailDto;

  @ApiProperty({ example: "2026-04-09T23:45:10.120Z" })
  timestamp!: string;

  @ApiProperty({ example: "/api/v1/tracked-products" })
  path!: string;
}
