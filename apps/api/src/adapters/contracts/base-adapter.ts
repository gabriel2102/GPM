import type {
  AdapterHealth,
  StoreAdapter,
} from "./supermarket-adapter.interface";

export abstract class BaseAdapter implements StoreAdapter {
  constructor(readonly code: string) {}

  supports(storeCode: string) {
    return storeCode === this.code;
  }

  abstract search(input: import("./supermarket-adapter.interface").SearchProductInput): Promise<
    import("./supermarket-adapter.interface").NormalizedSearchResult[]
  >;

  async healthCheck(): Promise<AdapterHealth> {
    return {
      code: this.code,
      ok: true,
      message: `${this.code} adapter ready`,
    };
  }

}
