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
import { StoreListQueryDto } from "../../common/query.dto";
import { CreateStoreDto } from "./dto/create-store.dto";
import { UpdateStoreDto } from "./dto/update-store.dto";
import { StoresService } from "./stores.service";

@ApiTags("stores")
@ApiExtraModels(SuccessEnvelopeDto, ErrorEnvelopeDto)
@Controller({ path: "stores", version: "1" })
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Post()
  @ApiOperation({ summary: "Create store" })
  @ApiBody({
    type: CreateStoreDto,
    examples: {
      default: {
        value: {
          name: "Lider",
          code: "lider",
          baseUrl: "https://www.lider.cl",
          requestDelayMs: 350,
          maxResults: 5,
          timeoutMs: 8000,
          isActive: true,
        },
      },
    },
  })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  create(@Body() dto: CreateStoreDto) {
    return this.storesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "List stores" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  findAll(@Query() query: StoreListQueryDto) {
    return this.storesService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get store by id" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  findOne(@Param("id") id: string) {
    return this.storesService.findOne(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update store" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  update(@Param("id") id: string, @Body() dto: UpdateStoreDto) {
    return this.storesService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete store" })
  @ApiOkResponse({ type: SuccessEnvelopeDto })
  remove(@Param("id") id: string) {
    return this.storesService.remove(id);
  }
}
