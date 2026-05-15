import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorEnvelopeDto, SuccessEnvelopeDto } from "../../common/api-response.dto";
import { PriceResultsQueryDto } from "../../common/query.dto";
import { PriceResultsService } from "./price-results.service";

@ApiTags("price-results")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Controller({ path: "", version: "1" })
export class PriceResultsController {
  constructor(private readonly priceResultsService: PriceResultsService) {}

  @Get("tracked-products/:id/current-results")
  @ApiOperation({ summary: "Get latest result per assigned store for a tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  currentResults(@Param("id") id: string, @Query() query: PriceResultsQueryDto) {
    return this.priceResultsService.getCurrentByProduct(id, query);
  }

  @Get("tracked-products/:id/history")
  @ApiOperation({ summary: "Get full price history for a tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  productHistory(@Param("id") id: string, @Query() query: PriceResultsQueryDto) {
    return this.priceResultsService.getHistoryByProduct(id, query);
  }
}
