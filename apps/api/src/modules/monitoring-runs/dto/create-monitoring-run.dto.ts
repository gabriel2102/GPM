import { IsArray, IsOptional } from "class-validator";

export class CreateMonitoringRunDto {
  @IsOptional()
  @IsArray()
  monitoredProductIds?: string[];

  @IsOptional()
  @IsArray()
  supermarketIds?: string[];
}
