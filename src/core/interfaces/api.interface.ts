/**
 * IApiService Interface
 * Defines the contract for all API operations
 */
export interface MutationRequestIntent {
  /**
   * Stable opaque key for one user-intended mutation. Reuse it only when retrying the same
   * semantic payload against an endpoint whose backend durably enforces idempotency.
   */
  idempotencyKey: string;
}

/** Backward-compatible transport options for mutation calls. */
export interface MutationRequestOptions {
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

/** Optional configuration for binary Blob download requests. */
export interface BlobRequestConfig {
  params?: Record<string, unknown>;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  idempotencyKey?: string;
}

/** Binary Blob payload paired with parsed response metadata headers. */
export interface BlobDownloadResult {
  blob: Blob;
  filename?: string;
  contentType?: string;
}

export interface IApiService {
  /**
   * GET request (authenticated)
   * @param endpoint - API endpoint
   * @param params - Query parameters
   * @param signal - AbortSignal for cancellation
   */
  get<T>(endpoint: string, params?: Record<string, unknown>, signal?: AbortSignal): Promise<T>;

  /**
   * GET request that returns binary data as Blob (authenticated)
   * Use for file downloads (PDF, images, etc.)
   * @param endpoint - API endpoint
   * @param signal - AbortSignal for cancellation
   */
  getBlob(endpoint: string, signal?: AbortSignal): Promise<Blob>;

  /**
   * GET request that returns binary data as Blob along with parsed
   * `Content-Disposition` filename and `Content-Type` metadata (authenticated).
   * @param endpoint - API endpoint
   * @param config - Optional query params, headers, or AbortSignal
   */
  getBlobWithMeta(endpoint: string, config?: BlobRequestConfig): Promise<BlobDownloadResult>;

  /**
   * POST request that returns binary data as Blob (authenticated)
   * Use for file exports/report generation (PDF, XLSX, CSV)
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param signal - AbortSignal for cancellation
   */
  postBlob(endpoint: string, data?: unknown, signal?: AbortSignal): Promise<Blob>;

  /**
   * POST request that returns binary data as Blob along with parsed
   * `Content-Disposition` filename and `Content-Type` metadata (authenticated).
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param config - Optional query params, headers, idempotencyKey, or AbortSignal
   */
  postBlobWithMeta(
    endpoint: string,
    data?: unknown,
    config?: BlobRequestConfig,
  ): Promise<BlobDownloadResult>;

  /**
   * GET request (public - no auth token)
   * Use this for endpoints that don't require authentication
   * @param endpoint - API endpoint
   * @param params - Query parameters
   * @param signal - AbortSignal for cancellation
   */
  getPublic<T>(
    endpoint: string,
    params?: Record<string, unknown>,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * POST request (authenticated)
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param signal - AbortSignal for cancellation
   */
  post<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * POST with bounded transport retries, enabled only when an explicit stable business
   * Idempotency-Key header is supplied. Use only for endpoints with server-side replay guarantees.
   */
  postWithRetry?<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * POST request (public - no auth token)
   * Use this for endpoints that don't require authentication (e.g., login, register)
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param signal - AbortSignal for cancellation
   * @param options - Mutation options including idempotency key and custom headers
   */
  postPublic<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * PUT request (authenticated)
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param signal - AbortSignal for cancellation
   */
  put<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * PATCH request (authenticated)
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param signal - AbortSignal for cancellation
   */
  patch<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T>;

  /**
   * DELETE request (authenticated)
   * @param endpoint - API endpoint
   * @param signal - AbortSignal for cancellation
   */
  delete<T>(endpoint: string, signal?: AbortSignal, options?: MutationRequestOptions): Promise<T>;

  /**
   * PUT with automatic refresh for 204 responses
   * @param endpoint - API endpoint
   * @param data - Request body
   * @param refreshEndpoint - Endpoint to fetch updated data
   * @param signal - AbortSignal for cancellation
   */
  putWithRefresh<T>(
    endpoint: string,
    data?: unknown,
    refreshEndpoint?: string,
    signal?: AbortSignal,
  ): Promise<T>;

  /**
   * Set the auth token
   * @param token - JWT token or null to clear
   */
  setAuthToken(token: string | null): void;

  /**
   * Get the current auth token
   */
  getAuthToken(): string | null;

  /**
   * Clear all auth tokens
   */
  clearTokens(): void;

  /**
   * Set token refresh handler
   * Called when access token is expired and needs refresh
   */
  setRefreshHandler(handler: () => Promise<string | null>): void;

  /**
   * Set the logout handler called when auth is irrecoverably lost.
   * This avoids circular dependency with the app store.
   */
  setLogoutHandler(handler: () => void): void;

  /**
   * Set the tenant context for multi-tenant operations
   * @param tenantId - Tenant ID or null to clear
   */
  setTenantContext(tenantId: string | null): void;
}
