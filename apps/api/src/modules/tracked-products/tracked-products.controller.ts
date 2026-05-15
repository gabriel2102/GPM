import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBody,
  ApiExtraModels,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";

import { ErrorEnvelopeDto, SuccessEnvelopeDto } from "../../common/api-response.dto";
import { PriceResultsQueryDto, TrackedProductsListQueryDto } from "../../common/query.dto";
import {
  AssignStoreDto,
  UpdateTrackedProductStoreDto,
  CreateTrackedProductDto,
} from "./dto/create-tracked-product.dto";
import { UpdateTrackedProductDto } from "./dto/update-tracked-product.dto";
import { TrackedProductsService } from "./tracked-products.service";
import { PriceSearchService } from "../price-search/price-search.service";
import { RunPriceSearchDto } from "../price-search/dto/run-price-search.dto";
import { SearchManyDto } from "../price-search/dto/search-many.dto";
import { PriceResultsService } from "../price-results/price-results.service";

@ApiTags("tracked-products")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Controller({ path: "tracked-products", version: "1" })
export class TrackedProductsController {
  constructor(
    private readonly trackedProductsService: TrackedProductsService,
    private readonly priceSearchService: PriceSearchService,
    private readonly priceResultsService: PriceResultsService,
  ) {}

  @Post()
  @ApiOperation({ summary: "Create tracked product" })
  @ApiBody({
    type: CreateTrackedProductDto,
    examples: {
      default: {
        value: {
          internalName: "Coca-Cola Zero 1.5L",
          defaultQuery: "coca cola zero 1.5l",
          isActive: true,
        },
      },
    },
  })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  create(@Body() dto: CreateTrackedProductDto) {
    return this.trackedProductsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "List tracked products" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  findAll(@Query() query: TrackedProductsListQueryDto) {
    return this.trackedProductsService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  findOne(@Param("id") id: string) {
    return this.trackedProductsService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  update(@Param("id") id: string, @Body() dto: UpdateTrackedProductDto) {
    return this.trackedProductsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  remove(@Param("id") id: string) {
    return this.trackedProductsService.remove(id);
  }

  @Get(":id/stores")
  @ApiOperation({ summary: "List assigned stores for a tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  listStores(@Param("id") id: string) {
    return this.trackedProductsService.listStores(id);
  }

  @Post(":id/stores")
  @ApiOperation({ summary: "Assign store to tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  assignStore(@Param("id") id: string, @Body() dto: AssignStoreDto) {
    return this.trackedProductsService.assignStore(id, dto);
  }

  @Patch(":id/stores/:assignmentId")
  @ApiOperation({ summary: "Update tracked product store assignment" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  updateStoreAssignment(
    @Param("id") id: string,
    @Param("assignmentId") assignmentId: string,
    @Body() dto: UpdateTrackedProductStoreDto,
  ) {
    return this.trackedProductsService.updateStoreAssignment(id, assignmentId, dto);
  }

  @Delete(":id/stores/:assignmentId")
  @ApiOperation({ summary: "Delete tracked product store assignment" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  removeStoreAssignment(
    @Param("id") id: string,
    @Param("assignmentId") assignmentId: string,
  ) {
    return this.trackedProductsService.removeStoreAssignment(id, assignmentId);
  }

  @Post(":id/search")
  @ApiOperation({ summary: "Execute manual search for one tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  searchOne(@Param("id") id: string, @Body() dto: RunPriceSearchDto) {
    return this.priceSearchService.runManualSearch(id, dto);
  }

  @Post("search-many")
  @ApiOperation({ summary: "Execute manual search for many tracked products" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  searchMany(@Body() dto: SearchManyDto) {
    return this.priceSearchService.runMany(dto);
  }

  @Get(":id/results")
  @ApiOperation({ summary: "Get current results for one tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  results(@Param("id") id: string, @Query() query: PriceResultsQueryDto) {
    return this.priceResultsService.getCurrentByProduct(id, query);
  }

  @Get(":id/history")
  @ApiOperation({ summary: "Get history for one tracked product" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  history(@Param("id") id: string, @Query() query: PriceResultsQueryDto) {
    return this.priceResultsService.getHistoryByProduct(id, query);
  }
}
