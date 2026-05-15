import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorEnvelopeDto, SuccessEnvelopeDto } from "../../common/api-response.dto";
import { TrackedProductsListQueryDto } from "../../common/query.dto";
import { DashboardService } from "./dashboard.service";

@ApiTags("dashboard")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Controller({ path: "dashboard", version: "1" })
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("products")
  @ApiOperation({ summary: "Get dashboard product rows for frontend dashboards" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  getDashboard(@Query() query: TrackedProductsListQueryDto) {
    return this.dashboardService.getConsolidatedDashboard(query);
  }
}
