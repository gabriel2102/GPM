export interface SearchDocument {
  url: string;
  html: string;
  status: number;
  fetchedAt: string;
  headers: Record<string, string>;
}

export interface ExtractionContext {
  baseUrl: string;
  query: string;
}

export interface RawProductCandidate {
  name?: string | null;
  brand?: string | null;
  normalPrice?: number | null;
  promoPrice?: number | null;
  unitPriceText?: string | null;
  availability?: "available" | "unavailable" | "unknown";
  url?: string | null;
  raw: unknown;
}

export interface SearchRequestConfig {
  searchUrlTemplate: string;
  resultUrlTemplate?: string;
  defaultHeaders?: Record<string, string>;
  queryParamName?: string;
}
