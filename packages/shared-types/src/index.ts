export type UserRole = "admin" | "operator";
export type UserStatus = "active" | "inactive";
export type MonitoringTriggerType = "manual" | "scheduled";
export type MonitoringRunStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "partial";
export type MonitoringItemStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "skipped";
export type AvailabilityStatus = "available" | "unavailable" | "unknown";

export type SupermarketCode =
  | "lider"
  | "jumbo"
  | "tottus"
  | "unimarc"
  | "santa-isabel";

export interface SupermarketSummary {
  id: string;
  code: SupermarketCode;
  name: string;
  baseUrl: string;
  isActive: boolean;
  priority: number;
}

export interface ProductSearchRule {
  id: string;
  supermarketId: string;
  supermarketCode: SupermarketCode;
  searchTerm: string;
  preferredBrand?: string | null;
  packagingHint?: string | null;
  skuHint?: string | null;
  isActive: boolean;
}

export interface MonitoredProductSummary {
  id: string;
  name: string;
  brand: string;
  category: string;
  referenceUnit: string;
  targetKeywords: string[];
  notes?: string | null;
  isActive: boolean;
  searchRules: ProductSearchRule[];
}

export interface MonitoringRunSummary {
  id: string;
  triggerType: MonitoringTriggerType;
  status: MonitoringRunStatus;
  startedAt: string;
  finishedAt?: string | null;
  createdByUserName?: string | null;
}

export interface PriceResultSummary {
  id: string;
  monitoredProductId: string;
  supermarketId: string;
  supermarketCode: SupermarketCode;
  matchedName: string;
  price: number;
  currency: string;
  unitPrice?: number | null;
  productUrl: string;
  availabilityStatus: AvailabilityStatus;
  confidenceScore: number;
  capturedAt: string;
}

export interface DashboardRow {
  productId: string;
  productName: string;
  brand: string;
  category: string;
  latestResults: PriceResultSummary[];
  bestPrice?: number | null;
  updatedAt?: string | null;
}

export interface SystemSetting {
  key: string;
  value: string;
  description?: string;
}
