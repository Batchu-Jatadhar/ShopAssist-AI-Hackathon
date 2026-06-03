export interface ApiResponse<T> {
  data: T;
  status: number;
  message?: string;
}

export interface ErrorResponse {
  error: string;
  statusCode: number;
  details?: Record<string, unknown>;
}
