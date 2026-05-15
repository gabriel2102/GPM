import { Controller, Get } from "@nestjs/common";

import { SettingsService } from "./settings.service";

@Controller({ path: "settings", version: "1" })
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  findAll() {
    return this.settingsService.findAll();
  }
}
