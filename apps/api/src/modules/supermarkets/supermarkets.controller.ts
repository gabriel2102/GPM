import { Body, Controller, Get, Patch, Post, Put } from "@nestjs/common";
import { Param } from "@nestjs/common/decorators";

import { CreateSupermarketDto } from "./dto/create-supermarket.dto";
import { UpdateSupermarketConfigDto } from "./dto/update-supermarket-config.dto";
import { UpdateSupermarketDto } from "./dto/update-supermarket.dto";
import { SupermarketsService } from "./supermarkets.service";

@Controller({ path: "supermarkets", version: "1" })
export class SupermarketsController {
  constructor(private readonly supermarketsService: SupermarketsService) {}

  @Get()
  findAll() {
    return this.supermarketsService.findAll();
  }

  @Post()
  create(@Body() payload: CreateSupermarketDto) {
    return this.supermarketsService.create(payload);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.supermarketsService.findOne(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() payload: UpdateSupermarketDto) {
    return this.supermarketsService.update(id, payload);
  }

  @Patch(":id/toggle")
  toggle(@Param("id") id: string) {
    return this.supermarketsService.toggle(id);
  }

  @Get(":id/config")
  getConfig(@Param("id") id: string) {
    return this.supermarketsService.getConfig(id);
  }

  @Put(":id/config")
  updateConfig(
    @Param("id") id: string,
    @Body() payload: UpdateSupermarketConfigDto,
  ) {
    return this.supermarketsService.updateConfig(id, payload);
  }

  @Get(":id/health")
  health(@Param("id") id: string) {
    return this.supermarketsService.health(id);
  }
}
