import { Controller, Get } from "@nestjs/common";
import {
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorEnvelopeDto, SuccessEnvelopeDto } from "../../common/api-response.dto";
import { Public } from "../auth/decorators/public.decorator";
import { HealthService } from "./health.service";

@ApiTags("health")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Public()
@Controller({ path: "", version: "1" })
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get("health")
  @ApiOperation({ summary: "Get service health status" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  health() {
    return this.healthService.status();
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  ready() {
    return this.healthService.readiness();
  }

  @Get("metrics")
  @ApiOperation({ summary: "Metrics placeholder endpoint" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  metrics() {
    return this.healthService.metrics();
  }
}
