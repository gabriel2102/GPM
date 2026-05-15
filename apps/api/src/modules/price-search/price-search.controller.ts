import { Controller, Get, Param } from "@nestjs/common";
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorEnvelopeDto, SuccessEnvelopeDto } from "../../common/api-response.dto";
import { PriceSearchService } from "./price-search.service";

@ApiTags("price-search")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Controller({ path: "price-search", version: "1" })
export class PriceSearchController {
  constructor(private readonly priceSearchService: PriceSearchService) {}

  @Get("runs/:id")
  @ApiOperation({ summary: "Get one price search run" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  findRun(@Param("id") id: string) {
    return this.priceSearchService.findRun(id);
  }
}
