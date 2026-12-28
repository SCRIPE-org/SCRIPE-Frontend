"use client";

import axios, {
  AxiosInstance,
  AxiosError,
  type AxiosResponse,
  type AxiosRequestTransformer,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import type {
  BlobDownloadResult,
  BlobRequestConfig,
  IApiService,
  MutationRequestOptions,
} from "../interfaces/api.interface";

import { toTransientAuthRefreshError } from "@core/auth/auth-failure-classifier";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import { getActivePrincipalKey } from "@core/common/active-principal";
import { authBroadcast } from "@core/common/broadcast-auth";
import { STORAGE_KEYS } from "../config/storage-keys";
import { DownloadInterceptedError, isExternalAbort } from "../errors/download-intercepted";
import { isExternalCustomDomain } from "@core/common/origin-routing";
import {
  createSessionSupersededError,
  getSessionAuthGeneration,
  isSupersededAuthFlightError,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";

import { buildRequestSecurityHeaders, setCsrfToken, requestLanguage } from "./api/request-security";
export { buildRequestSecurityHeaders };
import {
  decodeBlobErrorResponse,
  extractErrorMessage,
  apiResponseError,
} from "./api/response-errors";
import { download } from "./api/downloads";
import { buildConfig, hasExplicitIdempotencyKey } from "./api/request-config";
import { withRetry } from "./api/request-retry";
import { SessionReplay, type TrackedAuthRequestConfig } from "./api/session-replay";
import { handleForbidden } from "./api/forbidden";

const AUTH_SESSION_BOOTSTRAP_RE =
  /(?:\/auth\/(?:user\/(?:refresh|principal)|customer-account\/refresh)|\/customer-accounts\/current)(?:\?|$)/i;

/**
 * API Service Implementation using Axios
 *
 * Enterprise-grade HTTP client with:
 * - Automatic token refresh on 401
 * - Request/Response interceptors
 * - Typed responses
 * - AbortController support
 */
export class ApiService implements IApiService {
  private tenantRevision = 0;
  private axiosInstance: AxiosInstance;
  private axiosPublic: AxiosInstance;

  private refreshHandler: (() => Promise<string | null>) | null = null;
  private readonly replay = new SessionReplay();

  // Tenant context for X-Tenant-Context header
  // Eagerly read from sessionStorage so the header is set BEFORE any React effects run.
  // Without this, TanStack Query fires dashboard queries during render (before useEffect),
  // and they go out without the tenant context header.
  private tenantContextId: string | null = (() => {
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem(STORAGE_KEYS.tenant_context);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed?.id) return parsed.id;
        }
      } catch {
        // Ignore parse errors
      }
    }
    return null;
  })();

  // Logout handler — set externally to avoid circular dependency
  // (ApiService cannot import useAppStore directly)
  private logoutHandler: (() => void) | null = null;

  constructor(baseUrl: string = process.env.VITE_API_URL || "/api") {
    // A leading "/" means same-origin relative (the documented dev/monolith default,
    // e.g. "/api") — it must stay relative. Coercing it into `https://${baseUrl}`
    // produces an authority-less "https:///api" URL that resolves to a bogus host
    // (F-03). Only a bare host with no scheme (e.g. "api.scripe.org") needs coercion.
    const normalizedBaseUrl =
      baseUrl.startsWith("http") || baseUrl.startsWith("/") ? baseUrl : `https://${baseUrl}`;

    // Authenticated instance
    this.axiosInstance = axios.create({
      baseURL: normalizedBaseUrl,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      withCredentials: !isExternalCustomDomain(), // omit 3rd-contact cookies on external custom domains
    });

    // Public instance (no auth interceptors)
    this.axiosPublic = axios.create({
      baseURL: normalizedBaseUrl,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "ngrok-skip-browser-warning": "true",
      },
      withCredentials: !isExternalCustomDomain(),
    });

    // Axios can yield between request interceptors and transport dispatch.
    // Its final synchronous transform also runs on a 401 replay.
    const requireOwner = this.requireCurrentOwner.bind(this);
    const guardDispatch: AxiosRequestTransformer = function (data: unknown) {
      requireOwner(this);
      return data;
    };
    for (const client of [this.axiosInstance, this.axiosPublic]) {
      const transforms = client.defaults.transformRequest ?? [];
      client.defaults.transformRequest = [
        ...(Array.isArray(transforms) ? transforms : [transforms]),
        guardDispatch,
      ];
    }

    this.setupAuthenticatedRequests();
    this.setupAuthenticatedResponses();
    this.setupPublicInterceptors();
  }

  private resolveRequestWithCredentials(url?: string): boolean {
    if (!isExternalCustomDomain()) {
      return true;
    }
    return Boolean(url && url.startsWith("/api/auth/session/"));
  }

  private trackRequest(config: TrackedAuthRequestConfig): void {
    config._tenantRevision ??= this.tenantRevision;
    if (config._authSessionGen === undefined) {
      config._authSessionGen = getSessionAuthGeneration();
      config._authPrincipalKey = getActivePrincipalKey();
    }
    this.requireCurrentOwner(config);
  }

  /**
   * Setup request and response interceptors
   */
  private setupAuthenticatedRequests(): void {
    // Request interceptor - add auth token and tenant context
    this.axiosInstance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        this.trackRequest(config);
        config.withCredentials = this.resolveRequestWithCredentials(config.url);
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
          appLogger.auth("Token added to request");
        }

        const isMutating = ["post", "put", "patch", "delete"].includes(
          (config.method ?? "").toLowerCase(),
        );
        const securityHeaders = buildRequestSecurityHeaders({
          tenantContextId: this.tenantContextId,
          isMutating,
          url: config.url,
        });
        for (const [headerName, headerValue] of Object.entries(securityHeaders)) {
          if (headerName === "X-Sudo-Token" && config.headers?.["X-Sudo-Token"]) {
            continue;
          }
          config.headers[headerName] = headerValue;
        }
        if (this.tenantContextId) {
          appLogger.api(`Tenant context: ${this.tenantContextId}`);
        }

        // Defensive URL normalization: prevent double /api prefix when baseURL already ends with /api
        if (config.url?.startsWith("/api/")) {
          const currentBase = (config.baseURL || this.axiosInstance.defaults.baseURL || "").replace(
            /\/+$/,
            "",
          );
          if (currentBase.endsWith("/api")) {
            config.url = config.url.replace(/^\/api/, "");
          }
        }

        // Fix for 415 Unsupported Media Type with FormData
        if (config.data instanceof FormData) {
          // Let browser set Content-Type with boundary
          delete config.headers["Content-Type"];
        }

        appLogger.api(`${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error),
    );
  }

  private requireCurrentOwner(request: TrackedAuthRequestConfig): void {
    if (
      request._tenantRevision !== this.tenantRevision ||
      request._authSessionGen !== getSessionAuthGeneration() ||
      request._authPrincipalKey !== getActivePrincipalKey()
    )
      throw createSessionSupersededError();
  }

  private acceptResponse(response: AxiosResponse) {
    // Public login and authenticated calls share the same in-memory CSRF marker.
    // Discard superseded bodies and headers before either can affect the new session.
    this.requireCurrentOwner(response.config);

    const freshCsrfToken = response.headers["x-csrf-token"];
    if (freshCsrfToken) setCsrfToken(freshCsrfToken);
    appLogger.api(`Success: ${response.status}`);
    return response;
  }

  private setupAuthenticatedResponses(): void {
    this.axiosInstance.interceptors.response.use(
      (response) => this.acceptResponse(response),
      async (error: AxiosError) => {
        if (isSupersededAuthFlightError(error)) return Promise.reject(error);
        // Caller-initiated cancellation is control flow, not an API failure.
        // Preserve Axios's cancellation error for consumers and keep it out of
        // download-interception classification and global error logging.
        if (axios.isCancel(error) || error.config?.signal?.aborted) {
          return Promise.reject(error);
        }

        const originalRequest = error.config as TrackedAuthRequestConfig | undefined;
        const tenantChanged = () =>
          originalRequest?._tenantRevision !== undefined &&
          originalRequest._tenantRevision !== this.tenantRevision;
        if (tenantChanged()) return Promise.reject(createSessionSupersededError());
        if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
          return this.replay.retry(
            error,
            originalRequest,
            this.axiosInstance,
            this.refreshHandler,
            () => this.handleUnauthorized(),
          );
        }

        // Global check: if IDM or another download manager intercepted the download,
        // we throw DownloadInterceptedError BEFORE the error gets mangled.
        if (
          error.config?.responseType === "blob" &&
          !error.config.signal?.aborted &&
          isExternalAbort(error)
        ) {
          return Promise.reject(new DownloadInterceptedError());
        }

        await decodeBlobErrorResponse(error);

        if (error.response?.status === 403) {
          // The actor may have changed while the error body was being decoded.
          if (originalRequest?._tenantRevision !== undefined)
            this.requireCurrentOwner(originalRequest);
          return handleForbidden(error, this.axiosInstance, this.tenantContextId, () =>
            this.setTenantContext(null),
          );
        }

        // Log other errors
        const message = extractErrorMessage(error);
        const method = error.config?.method?.toUpperCase() ?? "GET";
        const url = error.config?.url ?? "unknown";
        appLogger.error(`API Error: ${message} (${method} ${url})`);
        return Promise.reject(apiResponseError(error, message));
      },
    );
  }
  private setupPublicInterceptors(): void {
    this.axiosPublic.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      this.trackRequest(config);
      config.withCredentials = this.resolveRequestWithCredentials(config.url);
      if (
        (!config.timeout || config.timeout <= 0) &&
        AUTH_SESSION_BOOTSTRAP_RE.test(config.url ?? "")
      ) {
        config.timeout = 15_000;
      }

      // Defensive URL normalization: prevent double /api prefix when baseURL already ends with /api
      if (config.url?.startsWith("/api/")) {
        const currentBase = (config.baseURL || this.axiosPublic.defaults.baseURL || "").replace(
          /\/+$/,
          "",
        );
        if (currentBase.endsWith("/api")) {
          config.url = config.url.replace(/^\/api/, "");
        }
      }
      config.headers["Accept-Language"] = requestLanguage();

      appLogger.api(`${config.method?.toUpperCase()} ${config.url} (public)`);
      return config;
    });

    this.axiosPublic.interceptors.response.use(
      (response) => this.acceptResponse(response),
      async (error: AxiosError) => {
        if (isSupersededAuthFlightError(error)) return Promise.reject(error);
        if (axios.isCancel(error) || error.config?.signal?.aborted) {
          if (
            error.config?.signal?.aborted &&
            AUTH_SESSION_BOOTSTRAP_RE.test(error.config?.url ?? "")
          ) {
            const reason = (error.config.signal as { reason?: unknown }).reason;
            if (reason instanceof Error) {
              return Promise.reject(reason);
            }
            return Promise.reject(toTransientAuthRefreshError(error));
          }
          return Promise.reject(error);
        }

        // Global check: IDM interception
        if (
          error.config?.responseType === "blob" &&
          !error.config.signal?.aborted &&
          isExternalAbort(error)
        ) {
          return Promise.reject(new DownloadInterceptedError());
        }

        await decodeBlobErrorResponse(error);

        const message = extractErrorMessage(error);
        appLogger.error(`API Error: ${message}`);
        return Promise.reject(apiResponseError(error, message));
      },
    );
  }
  /**
   * Unwrap response data (handles { data: T } wrapper)
   */
  private unwrap<T>(data: unknown): T {
    if (data && typeof data === "object" && "data" in data) {
      const response = data as { data: T; pagination?: unknown; meta?: unknown };
      // Preserve full structure if it has pagination or meta
      if ("pagination" in response || "meta" in response) {
        return data as T;
      }
      return response.data;
    }
    return data as T;
  }

  /**
   * Handle unauthorized - clear tokens and trigger store-based logout.
   * Uses Zustand store instead of window.location.href to preserve SPA state
   * and let RouteGuard handle the redirect.
   */
  private handleUnauthorized(): void {
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      appLogger.warn("Unauthorized - clearing tokens and triggering store logout");
      resetSessionRefreshCoordinator();
      this.clearTokens();
      // Broadcast to other tabs so they also log out
      authBroadcast.broadcastLogout();
      // Use the externally-set logout handler (wired by ServiceProvider)
      // This avoids circular dependency from require('@core/store/useAppStore')
      if (this.logoutHandler) {
        this.logoutHandler();
      }
    }
  }

  private buildConfig(
    signal?: AbortSignal,
    params?: Record<string, unknown>,
    options?: MutationRequestOptions,
  ) {
    return {
      ...buildConfig(signal, params, options),
      _tenantRevision: this.tenantRevision,
      _authSessionGen: getSessionAuthGeneration(),
      _authPrincipalKey: getActivePrincipalKey(),
    };
  }
  // ============================================
  // Authenticated Methods
  // ============================================

  async get<T>(
    endpoint: string,
    params?: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<T> {
    const response = await this.axiosInstance.get(endpoint, this.buildConfig(signal, params));
    return this.unwrap<T>(response.data);
  }

  private buildBlobAxiosConfig(config?: BlobRequestConfig): AxiosRequestConfig {
    const axiosConfig = this.buildConfig(config?.signal, config?.params, {
      headers: config?.headers,
      idempotencyKey: config?.idempotencyKey,
    });
    axiosConfig.responseType = "blob";
    return axiosConfig;
  }

  async getBlobWithMeta(endpoint: string, config?: BlobRequestConfig): Promise<BlobDownloadResult> {
    return download(
      () => this.axiosInstance.get<Blob>(endpoint, this.buildBlobAxiosConfig(config)),
      config?.signal,
    );
  }
  async postBlobWithMeta(
    endpoint: string,
    data?: unknown,
    config?: BlobRequestConfig,
  ): Promise<BlobDownloadResult> {
    return download(
      () => this.axiosInstance.post<Blob>(endpoint, data, this.buildBlobAxiosConfig(config)),
      config?.signal,
    );
  }
  async getBlob(endpoint: string, signal?: AbortSignal): Promise<Blob> {
    const result = await this.getBlobWithMeta(endpoint, signal ? { signal } : undefined);
    return result.blob;
  }

  async postBlob(endpoint: string, data?: unknown, signal?: AbortSignal): Promise<Blob> {
    const result = await this.postBlobWithMeta(endpoint, data, signal ? { signal } : undefined);
    return result.blob;
  }

  async post<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosInstance.post(
      endpoint,
      data,
      this.buildConfig(signal, undefined, options),
    );
    return this.unwrap<T>(response.data);
  }

  async put<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosInstance.put(
      endpoint,
      data,
      this.buildConfig(signal, undefined, options),
    );
    return this.unwrap<T>(response.data);
  }

  async patch<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosInstance.patch(
      endpoint,
      data,
      this.buildConfig(signal, undefined, options),
    );
    return this.unwrap<T>(response.data);
  }

  async delete<T>(
    endpoint: string,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosInstance.delete(
      endpoint,
      this.buildConfig(signal, undefined, options),
    );
    return this.unwrap<T>(response.data);
  }

  // ============================================
  // Public Methods (No Auth)
  // ============================================

  async getPublic<T>(
    endpoint: string,
    params?: Record<string, unknown>,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosPublic.get(
      endpoint,
      this.buildConfig(signal, params, options),
    );
    return this.unwrap<T>(response.data);
  }

  async postPublic<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    const response = await this.axiosPublic.post(
      endpoint,
      data,
      this.buildConfig(signal, undefined, options),
    );
    return this.unwrap<T>(response.data);
  }

  // ============================================
  // Retry-Enabled Methods (Auto-retry on 5xx)
  // ============================================

  /**
   * GET request with automatic retry on 5xx errors
   * Uses exponential backoff: 1s, 2s, 4s with jitter
   */
  async getWithRetry<T>(
    endpoint: string,
    params?: Record<string, unknown>,
    signal?: AbortSignal,
  ): Promise<T> {
    return withRetry(
      () => this.get<T>(endpoint, params, signal),
      () => this.tenantRevision,
    );
  }

  /**
   * POST retries require an explicit stable business intent key; without one, send only once.
   */
  async postWithRetry<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    return withRetry(
      () => this.post<T>(endpoint, data, signal, options),
      () => this.tenantRevision,
      hasExplicitIdempotencyKey(options),
    );
  }

  /**
   * PUT retries require an explicit stable business intent key; without one, send only once.
   */
  async putWithRetry<T>(
    endpoint: string,
    data?: unknown,
    signal?: AbortSignal,
    options?: MutationRequestOptions,
  ): Promise<T> {
    return withRetry(
      () => this.put<T>(endpoint, data, signal, options),
      () => this.tenantRevision,
      hasExplicitIdempotencyKey(options),
    );
  }

  // ============================================
  // Special Methods
  // ============================================

  async putWithRefresh<T>(
    endpoint: string,
    data?: unknown,
    refreshEndpoint?: string,
    signal?: AbortSignal,
  ): Promise<T> {
    const revision = this.tenantRevision;
    const response = await this.put<T>(endpoint, data, signal);

    // If 204 No Content, fetch updated data
    if (response == null || response === "") {
      appLogger.api("204 response, fetching updated data...");
      if (revision !== this.tenantRevision) throw createSessionSupersededError();
      const refreshUrl = refreshEndpoint || endpoint;
      return this.get<T>(refreshUrl, undefined, signal);
    }

    return response;
  }

  // ============================================
  // Token Management
  // ============================================

  setAuthToken(token: string | null): void {
    if (typeof window !== "undefined") {
      if (token) {
        secureTokenService.setAccessToken(token);
        appLogger.auth("Token saved");
      } else {
        secureTokenService.clearTokens();
        appLogger.auth("Tokens cleared");
      }
    }
  }

  getAuthToken(): string | null {
    if (typeof window !== "undefined") {
      return secureTokenService.getAccessToken();
    }
    return null;
  }

  clearTokens(): void {
    if (typeof window !== "undefined") {
      secureTokenService.clearTokens();
      appLogger.auth("All tokens cleared");
    }
  }

  /**
   * Set the refresh handler for automatic token refresh
   */
  setRefreshHandler(handler: () => Promise<string | null>): void {
    this.refreshHandler = handler;
    appLogger.auth("Refresh handler set");
  }

  /**
   * Set the logout handler called when auth is irrecoverably lost.
   * Wired by ServiceProvider to call useAppStore.getState().logout()
   * without circular dependency.
   */
  setLogoutHandler(handler: () => void): void {
    this.logoutHandler = handler;
    appLogger.auth("Logout handler set");
  }

  // ============================================
  // Tenant Context Management
  // ============================================

  /**
   * Set the current tenant context for X-Tenant-Context header
   * @param tenantId - The tenant ID to scope requests to, or null to clear
   */
  setTenantContext(tenantId: string | null): void {
    if (this.tenantContextId !== tenantId) this.tenantRevision++;
    this.tenantContextId = tenantId;
    if (tenantId) {
      appLogger.api(`Tenant context set: ${tenantId}`);
    } else {
      appLogger.api("Tenant context cleared");
    }
  }

  /**
   * Get the current tenant context ID
   */
  getTenantContext(): string | null {
    return this.tenantContextId;
  }
}
