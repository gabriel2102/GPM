export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: Record<string, unknown>;
}

export interface SuccessResponse<T> {
  success: true;
  data: T;
  meta?: ResponseMeta;
}

export interface ErrorResponse {
  success: false;
  error: {
    code: number;
    message: string | string[];
    details?: unknown;
  };
  timestamp: string;
  path: string;
}

export function successResponse<T>(
  data: T,
  meta?: ResponseMeta,
): SuccessResponse<T> {
  return meta ? { success: true, data, meta } : { success: true, data };
}
