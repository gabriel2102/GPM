export interface SearchProductInput {
  trackedProductId: string;
  storeId: string;
  storeCode: string;
  storeName: string;
  storeBaseUrl: string;
  searchTerm: string;
  productContext: {
    internalName: string;
    brand?: string | null;
  };
  requestDelayMs: number;
  maxResults: number;
  timeoutMs: number;
  config?: Record<string, unknown> | null;
}

export interface NormalizedSearchResult {
  matchedName: string;
  normalPrice?: number | null;
  promoPrice?: number | null;
  unitPriceText?: string | null;
  productUrl: string;
  availability: "available" | "unavailable" | "unknown";
  rawPayload?: unknown;
}

export interface AdapterHealth {
  code: string;
  ok: boolean;
  message: string;
}

export interface StoreAdapter {
  readonly code: string;
  supports(storeCode: string): boolean;
  search(input: SearchProductInput): Promise<NormalizedSearchResult[]>;
  healthCheck(): Promise<AdapterHealth>;
}
