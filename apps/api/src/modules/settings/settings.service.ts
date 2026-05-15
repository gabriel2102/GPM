import { Injectable } from "@nestjs/common";

import { mockSettings } from "../../common/mock-data";

@Injectable()
export class SettingsService {
  findAll() {
    return mockSettings;
  }
}
