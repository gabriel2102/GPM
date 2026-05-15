import type {
  OverviewResponseDto,
  SettingsResponseDto,
} from "@grupi/api-contracts";
import type {
  DashboardRow,
  MonitoredProductSummary,
  MonitoringRunSummary,
  PriceResultSummary,
  SupermarketSummary,
} from "@grupi/shared-types";

export const mockSupermarkets: SupermarketSummary[] = [
  {
    id: "sm_lider",
    code: "lider",
    name: "Lider",
    baseUrl: "https://www.lider.cl",
    isActive: true,
    priority: 1,
  },
  {
    id: "sm_jumbo",
    code: "jumbo",
    name: "Jumbo",
    baseUrl: "https://www.jumbo.cl",
    isActive: true,
    priority: 2,
  },
  {
    id: "sm_tottus",
    code: "tottus",
    name: "Tottus",
    baseUrl: "https://tottus.falabella.com",
    isActive: true,
    priority: 3,
  },
  {
    id: "sm_unimarc",
    code: "unimarc",
    name: "Unimarc",
    baseUrl: "https://www.unimarc.cl",
    isActive: true,
    priority: 4,
  },
  {
    id: "sm_santa",
    code: "santa-isabel",
    name: "Santa Isabel",
    baseUrl: "https://www.santaisabel.cl",
    isActive: true,
    priority: 5,
  },
];

export const mockProducts: MonitoredProductSummary[] = [
  {
    id: "prd_coca_15",
    name: "Coca-Cola Zero 1.5L",
    brand: "Coca-Cola",
    category: "Bebidas",
    referenceUnit: "1.5L",
    targetKeywords: ["coca cola zero", "1.5l", "bebida"],
    notes: "Producto sensible a promociones semanales",
    isActive: true,
    searchRules: mockSupermarkets.map((market) => ({
      id: `rule_${market.code}`,
      supermarketId: market.id,
      supermarketCode: market.code,
      searchTerm: "coca cola zero 1.5l",
      preferredBrand: "Coca-Cola",
      packagingHint: "botella",
      skuHint: null,
      isActive: true,
    })),
  },
  {
    id: "prd_arroz",
    name: "Arroz Tucapel Grado 2 1kg",
    brand: "Tucapel",
    category: "Despensa",
    referenceUnit: "1kg",
    targetKeywords: ["arroz tucapel", "1kg"],
    notes: null,
    isActive: true,
    searchRules: mockSupermarkets.slice(0, 4).map((market) => ({
      id: `rule_arroz_${market.code}`,
      supermarketId: market.id,
      supermarketCode: market.code,
      searchTerm: "arroz tucapel grado 2 1kg",
      preferredBrand: "Tucapel",
      packagingHint: "bolsa",
      skuHint: null,
      isActive: true,
    })),
  },
];

export const mockRuns: MonitoringRunSummary[] = [
  {
    id: "run_001",
    triggerType: "scheduled",
    status: "completed",
    startedAt: new Date("2026-04-09T10:30:00.000Z").toISOString(),
    finishedAt: new Date("2026-04-09T10:34:00.000Z").toISOString(),
    createdByUserName: "Scheduler",
  },
  {
    id: "run_002",
    triggerType: "manual",
    status: "partial",
    startedAt: new Date("2026-04-09T16:15:00.000Z").toISOString(),
    finishedAt: new Date("2026-04-09T16:18:00.000Z").toISOString(),
    createdByUserName: "Equipo Grupi",
  },
];

export const mockPriceResults: PriceResultSummary[] = [
  {
    id: "res_1",
    monitoredProductId: "prd_coca_15",
    supermarketId: "sm_lider",
    supermarketCode: "lider",
    matchedName: "Coca-Cola Zero 1.5L",
    price: 1990,
    currency: "CLP",
    unitPrice: 1326.67,
    productUrl: "https://www.lider.cl/producto/coca-cola-zero",
    availabilityStatus: "available",
    confidenceScore: 0.97,
    capturedAt: new Date("2026-04-09T16:17:00.000Z").toISOString(),
  },
  {
    id: "res_2",
    monitoredProductId: "prd_coca_15",
    supermarketId: "sm_jumbo",
    supermarketCode: "jumbo",
    matchedName: "Bebida Coca-Cola Zero 1.5L",
    price: 2140,
    currency: "CLP",
    unitPrice: 1426.67,
    productUrl: "https://www.jumbo.cl/producto/coca-cola-zero",
    availabilityStatus: "available",
    confidenceScore: 0.95,
    capturedAt: new Date("2026-04-09T16:17:00.000Z").toISOString(),
  },
  {
    id: "res_3",
    monitoredProductId: "prd_arroz",
    supermarketId: "sm_lider",
    supermarketCode: "lider",
    matchedName: "Arroz Tucapel Grado 2 1kg",
    price: 1590,
    currency: "CLP",
    unitPrice: 1590,
    productUrl: "https://www.lider.cl/producto/arroz-tucapel",
    availabilityStatus: "available",
    confidenceScore: 0.98,
    capturedAt: new Date("2026-04-09T16:17:00.000Z").toISOString(),
  },
];

export const dashboardRows: DashboardRow[] = mockProducts.map((product) => {
  const latestResults = mockPriceResults.filter(
    (result) => result.monitoredProductId === product.id,
  );

  return {
    productId: product.id,
    productName: product.name,
    brand: product.brand,
    category: product.category,
    bestPrice:
      latestResults.length > 0
        ? Math.min(...latestResults.map((result) => result.price))
        : null,
    updatedAt:
      latestResults.length > 0
        ? latestResults[0]?.capturedAt ?? null
        : null,
    latestResults,
  };
});

export const mockOverview: OverviewResponseDto = {
  totals: {
    monitoredProducts: mockProducts.length,
    activeSupermarkets: mockSupermarkets.filter((market) => market.isActive)
      .length,
    lastRunAt: mockRuns[0]?.finishedAt ?? null,
    monitoredLinks: mockPriceResults.length,
  },
  runs: mockRuns,
  topRows: dashboardRows,
};

export const mockSettings: SettingsResponseDto = {
  items: [
    {
      key: "defaultCron",
      value: "0 */6 * * *",
      description: "Frecuencia sugerida para corridas automáticas",
    },
    {
      key: "defaultTimeoutMs",
      value: "8000",
      description: "Timeout por solicitud a retailer",
    },
    {
      key: "userAgent",
      value: "GrupiPriceMonitor/0.1",
      description: "Identificador técnico para clientes HTTP",
    },
  ],
};
