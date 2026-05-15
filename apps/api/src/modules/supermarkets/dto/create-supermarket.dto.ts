import { IsBoolean, IsInt, IsOptional, IsString, IsUrl } from "class-validator";

export class CreateSupermarketDto {
  @IsString()
  code!: string;

  @IsString()
  name!: string;

  @IsUrl()
  baseUrl!: string;

  @IsString()
  adapterKey!: string;

  @IsInt()
  priority!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
