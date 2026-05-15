import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
} from "@nestjs/common";
import { Param } from "@nestjs/common/decorators";

import { CreateMonitoredProductDto } from "./dto/create-monitored-product.dto";
import { CreateSearchRuleDto } from "./dto/create-search-rule.dto";
import { UpdateMonitoredProductDto } from "./dto/update-monitored-product.dto";
import { MonitoredProductsService } from "./monitored-products.service";

@Controller({ path: "monitored-products", version: "1" })
export class MonitoredProductsController {
  constructor(
    private readonly monitoredProductsService: MonitoredProductsService,
  ) {}

  @Get()
  findAll() {
    return this.monitoredProductsService.findAll();
  }

  @Post()
  create(@Body() payload: CreateMonitoredProductDto) {
    return this.monitoredProductsService.create(payload);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.monitoredProductsService.findOne(id);
  }

  @Patch(":id")
  update(
    @Param("id") id: string,
    @Body() payload: UpdateMonitoredProductDto,
  ) {
    return this.monitoredProductsService.update(id, payload);
  }

  @Patch(":id/toggle")
  toggle(@Param("id") id: string) {
    return this.monitoredProductsService.toggle(id);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.monitoredProductsService.remove(id);
  }

  @Get(":id/search-rules")
  getSearchRules(@Param("id") id: string) {
    return this.monitoredProductsService.getSearchRules(id);
  }

  @Post(":id/search-rules")
  createSearchRule(
    @Param("id") id: string,
    @Body() payload: CreateSearchRuleDto,
  ) {
    return this.monitoredProductsService.createSearchRule(id, payload);
  }

  @Patch(":id/search-rules/:ruleId")
  updateSearchRule(
    @Param("id") id: string,
    @Param("ruleId") ruleId: string,
    @Body() payload: Partial<CreateSearchRuleDto>,
  ) {
    return this.monitoredProductsService.updateSearchRule(id, ruleId, payload);
  }

  @Delete(":id/search-rules/:ruleId")
  deleteSearchRule(@Param("id") id: string, @Param("ruleId") ruleId: string) {
    return this.monitoredProductsService.deleteSearchRule(id, ruleId);
  }
}
