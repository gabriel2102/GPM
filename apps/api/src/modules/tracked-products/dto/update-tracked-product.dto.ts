import { PartialType } from "@nestjs/swagger";

import { CreateTrackedProductDto } from "./create-tracked-product.dto";

export class UpdateTrackedProductDto extends PartialType(CreateTrackedProductDto) {}
