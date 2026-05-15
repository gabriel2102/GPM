import type {
  DashboardRow,
  MonitoredProductSummary,
  MonitoringRunSummary,
  PriceResultSummary,
  SupermarketSummary,
  SystemSetting,
  UserRole,
  UserStatus,
} from "@grupi/shared-types";

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthResponseDto {
  accessToken: string;
  user: AuthUserDto;
}

export interface OverviewResponseDto {
  totals: {
    monitoredProducts: number;
    activeSupermarkets: number;
    lastRunAt?: string | null;
    monitoredLinks: number;
  };
  runs: MonitoringRunSummary[];
  topRows: DashboardRow[];
}

export interface ProductsComparisonResponseDto {
  rows: DashboardRow[];
  supermarkets: SupermarketSummary[];
}

export interface CreateMonitoredProductDto {
  name: string;
  brand: string;
  category: string;
  referenceUnit: string;
  targetKeywords: string[];
  notes?: string;
}

export interface UpdateMonitoredProductDto
  extends Partial<CreateMonitoredProductDto> {
  isActive?: boolean;
}

export interface CreateSearchRuleDto {
  supermarketId: string;
  searchTerm: string;
  preferredBrand?: string;
  packagingHint?: string;
  skuHint?: string;
  isActive?: boolean;
}

export interface CreateSupermarketDto {
  code: string;
  name: string;
  baseUrl: string;
  adapterKey: string;
  priority: number;
  isActive?: boolean;
}

export interface UpdateSupermarketDto extends Partial<CreateSupermarketDto> {}

export interface SupermarketConfigDto {
  requestTimeoutMs: number;
  searchStrategy: string;
  rateLimitMs: number;
  headersJson?: Record<string, string>;
}

export interface CreateMonitoringRunDto {
  monitoredProductIds?: string[];
  supermarketIds?: string[];
}

export interface MonitoredProductsResponseDto {
  items: MonitoredProductSummary[];
}

export interface SupermarketsResponseDto {
  items: SupermarketSummary[];
}

export interface MonitoringRunsResponseDto {
  items: MonitoringRunSummary[];
}

export interface PriceResultsResponseDto {
  items: PriceResultSummary[];
}

export interface SettingsResponseDto {
  items: SystemSetting[];
}
