export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  picture: string | null;
  role: "admin" | "viewer";
  status: "pending" | "active" | "disabled";
}

export interface ManagedUser extends CurrentUser {
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: Record<string, unknown>;
}

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: number;
    message: string | string[];
    details?: unknown;
  };
  timestamp: string;
  path: string;
}

export interface Store {
  id: string;
  name: string;
  code: string;
  baseUrl: string;
  requestDelayMs: number;
  maxResults: number;
  timeoutMs: number;
  isActive: boolean;
  configJson?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoreAssignment {
  id: string;
  trackedProductId: string;
  storeId: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  store?: Pick<Store, "id" | "name" | "code" | "isActive">;
}

export interface TrackedProduct {
  id: string;
  internalName: string;
  defaultQuery: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  stores?: StoreAssignment[];
}

export interface PriceResultRecord {
  id: string;
  foundName: string;
  officialUrl: string;
  normalPrice?: number | null;
  promoPrice?: number | null;
  unitPriceText?: string | null;
  availability: "available" | "unavailable" | "unknown";
  rawPayload?: unknown;
  searchedAt: string;
}

export interface CurrentResultRow {
  store: Store;
  assignment: StoreAssignment;
  latestResult: (PriceResultRecord & {
    priceSearchRun?: {
      id: string;
      status: string;
      startedAt: string;
      finishedAt?: string | null;
    } | null;
  }) | null;
}

export interface HistoryResultRow extends PriceResultRecord {
  trackedProductId: string;
  storeId: string;
  priceSearchRunId?: string | null;
  store: Store;
  priceSearchRun?: {
    id: string;
    status: string;
    startedAt: string;
    finishedAt?: string | null;
  } | null;
}

export interface PriceSearchRun {
  id: string;
  trackedProductId: string;
  status: "pending" | "running" | "completed" | "failed" | "partial";
  startedAt: string;
  finishedAt?: string | null;
  summaryJson?: Record<string, unknown> | null;
  trackedProduct?: TrackedProduct;
  priceResults?: HistoryResultRow[];
}

export interface DashboardRow {
  trackedProductId: string;
  internalName: string;
  defaultQuery: string;
  bestCurrentPrice?: number | null;
  stores: Array<{
    storeId: string;
    storeCode: string;
    storeName: string;
    latestResult: {
      id: string;
      foundName: string;
      officialUrl: string;
      normalPrice?: number | null;
      promoPrice?: number | null;
      unitPriceText?: string | null;
      availability: "available" | "unavailable" | "unknown";
      searchedAt: string;
    } | null;
  }>;
}

export interface DashboardProductsResponse {
  summary: {
    activeStores: number;
    activeTrackedProducts: number;
    lastRunAt?: string | null;
  };
  stores: Store[];
  rows: DashboardRow[];
}

export interface SearchParams {
  page?: number;
  limit?: number;
  q?: string;
  isActive?: boolean;
  storeId?: string;
  code?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ProductFormPayload {
  internalName: string;
  defaultQuery: string;
  isActive: boolean;
}

export interface StoreFormPayload {
  name: string;
  code: string;
  baseUrl: string;
  requestDelayMs: number;
  maxResults: number;
  timeoutMs: number;
  isActive: boolean;
  configJson?: Record<string, unknown>;
}

export interface ProductStorePayload {
  storeId: string;
  isActive?: boolean;
}

export interface SearchOnePayload {
  storeIds?: string[];
}

export interface SearchManyPayload {
  trackedProductIds: string[];
  storeIds?: string[];
}

export class ApiRequestError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.details = details;
  }
}

function buildQuery(params?: SearchParams) {
  const search = new URLSearchParams();
  if (!params) {
    return "";
  }

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") {
      return;
    }
    search.set(key, String(value));
  });

  const query = search.toString();
  return query ? `?${query}` : "";
}

async function buildServerCookieHeader(): Promise<string | undefined> {
  if (typeof window !== "undefined") {
    return undefined;
  }
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const all = store.getAll();
  if (all.length === 0) {
    return undefined;
  }
  return all.map((cookie) => `${cookie.name}=${cookie.value}`).join("; ");
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options?: { revalidate?: number; allowUnauthorized?: boolean },
): Promise<ApiEnvelope<T>> {
  const isGetRequest = !init?.method || init.method === "GET";
  const cookieHeader = await buildServerCookieHeader();

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      ...(init?.headers ?? {}),
    },
    cache: isGetRequest ? "no-store" : init?.cache,
    next: isGetRequest ? undefined : init?.next,
  });

  if (response.status === 401 && !options?.allowUnauthorized) {
    if (typeof window === "undefined") {
      const { redirect } = await import("next/navigation");
      redirect("/login?reason=expired");
    } else {
      window.location.href = "/login?reason=expired";
    }
  }

  const payload = (await response.json()) as ApiEnvelope<T> | ApiErrorEnvelope;

  if (!response.ok || !payload.success) {
    const errorPayload = payload as ApiErrorEnvelope;
    throw new ApiRequestError(
      Array.isArray(errorPayload.error?.message)
        ? errorPayload.error.message.join(", ")
        : errorPayload.error?.message ?? "Unexpected API error",
      response.status,
      errorPayload.error?.details,
    );
  }

  return payload as ApiEnvelope<T>;
}

export function getStores(params?: SearchParams) {
  return request<Store[]>(`/stores${buildQuery(params)}`, undefined, {
    revalidate: 20,
  });
}

export function getStore(id: string) {
  return request<Store>(`/stores/${id}`, undefined, { revalidate: 20 });
}

export function createStore(payload: StoreFormPayload) {
  return request<Store>("/stores", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateStore(id: string, payload: Partial<StoreFormPayload>) {
  return request<Store>(`/stores/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteStore(id: string) {
  return request<{ id: string; deleted: true }>(`/stores/${id}`, {
    method: "DELETE",
  });
}

export function getTrackedProducts(params?: SearchParams) {
  return request<TrackedProduct[]>(
    `/tracked-products${buildQuery(params)}`,
    undefined,
    { revalidate: 10 },
  );
}

export function getTrackedProduct(id: string) {
  return request<TrackedProduct>(`/tracked-products/${id}`, undefined, {
    revalidate: 10,
  });
}

export function createTrackedProduct(payload: ProductFormPayload) {
  return request<TrackedProduct>("/tracked-products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTrackedProduct(
  id: string,
  payload: Partial<ProductFormPayload>,
) {
  return request<TrackedProduct>(`/tracked-products/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteTrackedProduct(id: string) {
  return request<{ id: string; deleted: true }>(`/tracked-products/${id}`, {
    method: "DELETE",
  });
}

export function getTrackedProductStores(id: string) {
  return request<StoreAssignment[]>(`/tracked-products/${id}/stores`, undefined, {
    revalidate: 10,
  });
}

export function assignStoreToTrackedProduct(
  id: string,
  payload: ProductStorePayload,
) {
  return request<StoreAssignment>(`/tracked-products/${id}/stores`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateTrackedProductStoreAssignment(
  trackedProductId: string,
  assignmentId: string,
  payload: Partial<ProductStorePayload>,
) {
  return request<StoreAssignment>(
    `/tracked-products/${trackedProductId}/stores/${assignmentId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
}

export function searchTrackedProduct(id: string, payload?: SearchOnePayload) {
  return request<PriceSearchRun>(`/tracked-products/${id}/search`, {
    method: "POST",
    body: JSON.stringify(payload ?? {}),
  });
}

export function searchManyTrackedProducts(payload: SearchManyPayload) {
  return request<PriceSearchRun[]>("/tracked-products/search-many", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getTrackedProductResults(id: string, params?: SearchParams) {
  return request<{
    trackedProduct: TrackedProduct;
    items: CurrentResultRow[];
  }>(`/tracked-products/${id}/results${buildQuery(params)}`, undefined, {
    revalidate: 10,
  });
}

export function getTrackedProductHistory(id: string, params?: SearchParams) {
  return request<{
    trackedProduct: TrackedProduct;
    items: HistoryResultRow[];
  }>(`/tracked-products/${id}/history${buildQuery(params)}`, undefined, {
    revalidate: 10,
  });
}

export function getDashboardProducts(params?: SearchParams) {
  return request<DashboardProductsResponse>(
    `/dashboard/products${buildQuery(params)}`,
    undefined,
    { revalidate: 10 },
  );
}

export function getCurrentUser() {
  return request<CurrentUser>("/auth/me", undefined, {
    allowUnauthorized: false,
  });
}

export async function getCurrentUserSafe(): Promise<CurrentUser | null> {
  try {
    const response = await request<CurrentUser>("/auth/me", undefined, {
      allowUnauthorized: true,
    });
    return response.data;
  } catch {
    return null;
  }
}

export function listManagedUsers() {
  return request<ManagedUser[]>("/users");
}

export function updateManagedUser(
  id: string,
  payload: { role?: "admin" | "viewer"; status?: "pending" | "active" | "disabled" },
) {
  return request<ManagedUser>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function logout() {
  return request<{ loggedOut: true }>("/auth/logout", {
    method: "POST",
  }, { allowUnauthorized: true });
}

export function getHealth() {
  return request<{
    status: string;
    service: string;
    timestamp: string;
    db: string;
    adapters: Array<{ code: string; ok: boolean; message: string }>;
  }>("/health", undefined, { revalidate: 15 });
}
