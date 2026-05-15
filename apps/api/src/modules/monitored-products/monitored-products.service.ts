import { Injectable, NotFoundException } from "@nestjs/common";

import { mockProducts, mockSupermarkets } from "../../common/mock-data";
import { CreateMonitoredProductDto } from "./dto/create-monitored-product.dto";
import { CreateSearchRuleDto } from "./dto/create-search-rule.dto";
import { UpdateMonitoredProductDto } from "./dto/update-monitored-product.dto";

@Injectable()
export class MonitoredProductsService {
  private products = [...mockProducts];

  findAll() {
    return { items: this.products };
  }

  findOne(id: string) {
    const product = this.products.find((item) => item.id === id);
    if (!product) {
      throw new NotFoundException("Monitored product not found");
    }
    return product;
  }

  create(payload: CreateMonitoredProductDto) {
    const product = {
      id: `prd_${Date.now()}`,
      ...payload,
      notes: payload.notes ?? null,
      isActive: true,
      searchRules: [],
    };
    this.products = [...this.products, product];
    return product;
  }

  update(id: string, payload: UpdateMonitoredProductDto) {
    const current = this.findOne(id);
    const updated = { ...current, ...payload };
    this.products = this.products.map((item) => (item.id === id ? updated : item));
    return updated;
  }

  toggle(id: string) {
    const current = this.findOne(id);
    return this.update(id, { isActive: !current.isActive });
  }

  remove(id: string) {
    this.findOne(id);
    this.products = this.products.filter((item) => item.id !== id);
    return { success: true };
  }

  getSearchRules(id: string) {
    return this.findOne(id).searchRules;
  }

  createSearchRule(id: string, payload: CreateSearchRuleDto) {
    const current = this.findOne(id);
    const supermarket = mockSupermarkets.find((item) => item.id === payload.supermarketId);
    if (!supermarket) {
      throw new NotFoundException("Supermarket not found");
    }
    const rule = {
      id: `rule_${Date.now()}`,
      supermarketId: payload.supermarketId,
      supermarketCode: supermarket.code,
      searchTerm: payload.searchTerm,
      preferredBrand: payload.preferredBrand ?? null,
      packagingHint: payload.packagingHint ?? null,
      skuHint: payload.skuHint ?? null,
      isActive: payload.isActive ?? true,
    };
    const updated = { ...current, searchRules: [...current.searchRules, rule] };
    this.products = this.products.map((item) => (item.id === id ? updated : item));
    return rule;
  }

  updateSearchRule(id: string, ruleId: string, payload: Partial<CreateSearchRuleDto>) {
    const current = this.findOne(id);
    const updated = {
      ...current,
      searchRules: current.searchRules.map((rule) =>
        rule.id === ruleId ? { ...rule, ...payload } : rule,
      ),
    };
    this.products = this.products.map((item) => (item.id === id ? updated : item));
    return updated.searchRules.find((rule) => rule.id === ruleId);
  }

  deleteSearchRule(id: string, ruleId: string) {
    const current = this.findOne(id);
    const updated = {
      ...current,
      searchRules: current.searchRules.filter((rule) => rule.id !== ruleId),
    };
    this.products = this.products.map((item) => (item.id === id ? updated : item));
    return { success: true };
  }
}
