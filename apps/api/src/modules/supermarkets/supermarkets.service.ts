import { Injectable, NotFoundException } from "@nestjs/common";
import type { SupermarketConfigDto } from "@grupi/api-contracts";
import type { SupermarketCode } from "@grupi/shared-types";

import { mockSupermarkets } from "../../common/mock-data";
import { AdaptersRegistry } from "../../adapters/adapters.registry";
import { CreateSupermarketDto } from "./dto/create-supermarket.dto";
import { UpdateSupermarketConfigDto } from "./dto/update-supermarket-config.dto";
import { UpdateSupermarketDto } from "./dto/update-supermarket.dto";

@Injectable()
export class SupermarketsService {
  private supermarkets = [...mockSupermarkets];
  private readonly configs = new Map<string, SupermarketConfigDto>(
    mockSupermarkets.map((market) => [
      market.id,
      {
        requestTimeoutMs: 8000,
        searchStrategy: "keyword",
        rateLimitMs: 300,
        headersJson: { "x-grupi-source": market.code },
      },
    ]),
  );

  constructor(private readonly adaptersRegistry: AdaptersRegistry) {}

  findAll() {
    return { items: this.supermarkets };
  }

  findOne(id: string) {
    const supermarket = this.supermarkets.find((item) => item.id === id);
    if (!supermarket) {
      throw new NotFoundException("Supermarket not found");
    }
    return supermarket;
  }

  create(payload: CreateSupermarketDto) {
    const supermarket = {
      id: `sm_${Date.now()}`,
      code: payload.code as SupermarketCode,
      name: payload.name,
      baseUrl: payload.baseUrl,
      isActive: payload.isActive ?? true,
      priority: payload.priority,
    };
    this.supermarkets = [...this.supermarkets, supermarket];
    return supermarket;
  }

  update(id: string, payload: UpdateSupermarketDto) {
    const current = this.findOne(id);
    const updated = {
      ...current,
      ...payload,
      code: (payload.code as SupermarketCode | undefined) ?? current.code,
    };
    this.supermarkets = this.supermarkets.map((item) =>
      item.id === id ? updated : item,
    );
    return updated;
  }

  toggle(id: string) {
    const current = this.findOne(id);
    return this.update(id, { isActive: !current.isActive });
  }

  getConfig(id: string) {
    this.findOne(id);
    return this.configs.get(id);
  }

  updateConfig(id: string, payload: UpdateSupermarketConfigDto) {
    this.findOne(id);
    this.configs.set(id, payload);
    return payload;
  }

  async health(id: string) {
    const supermarket = this.findOne(id);
    const adapter = this.adaptersRegistry.getByCode(supermarket.code);
    return adapter?.healthCheck() ?? { code: supermarket.code, ok: false, message: "Adapter missing" };
  }
}
