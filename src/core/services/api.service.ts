/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import axios, {
  AxiosInstance,
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import type {
  BlobDownloadResult,
  BlobRequestConfig,
  IApiService,
  MutationRequestOptions,
} from "../interfaces/api.interface";
import { parseContentDispositionFilename } from "@core/common/file-download";
import { appLogger } from "@core/common/logger";
import { ERROR_CODES } from "@core/common/error-handler";
import { secureTokenService } from "@core/common/secure-token-service";
import { getActivePrincipalKey } from "@core/common/active-principal";
import { authBroadcast } from "@core/common/broadcast-auth";
import { STORAGE_KEYS } from "../config/storage-keys";
import { DownloadInterceptedError, isExternalAbort } from "../errors/download-intercepted";
import { translateCore } from "@core/common/i18n-outside-react";
import { isExternalCustomDomain } from "@core/common/origin-routing";
import { useSudoStore } from "@core/store/useSudoStore";
import { notifyTenantContextRejected } from "./tenant-context-reset";
import {
  isTransientAuthFailure,
  parseRetryAfterMs,
  toTransientAuthRefreshError,
} from "@core/auth/auth-failure-classifier";
import {
  getLastCoordinatedRefreshToken,
  getLastRefreshOutcome,
  getSessionAuthGeneration,
  hasPendingAdoptedPolicyVerification,
  isLastRefreshFailureTransient,
  isSupersededAuthFlightError,
  resetSessionRefreshCoordinator,
} from "@core/auth/session-refresh-coordinator";

type TrackedAuthRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _authSessionGen?: number;
  _authPrincipalKey?: string | null;
};

/**
 * Generate a UUID v4 string.
 * Uses crypto.randomUUID() when available (secure contexts / HTTPS),
 * falls back to crypto.getRandomValues() (available in ALL contexts).
 * Both paths are cryptographically secure.
 */
function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback: manual UUID v4 via crypto.getRandomValues()
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant 10
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * S0.15: Enterprise-grade CSRF token store.
 *
 * OWASP Signed Double-Submit Cookie pattern with cross-origin SPA delivery.
 *
 * The backend issues a fresh HMAC-signed CSRF token on EVERY response via
 * the X-CSRF-Token response header (exposed via CORS). We capture it here
 * and echo it back on state-changing requests (POST/PUT/PATCH/DELETE).
 *
 * Why NOT read document.cookie:
 *   The __Host- cookie is set on the BACKEND domain (onrender.com), but the
 *   frontend is on admin.scripe.org. Same-Origin Policy prevents JS on one domain
 *   from reading cookies set by another domain via document.cookie.
 *
 * Why this is still CSRF-safe:
 *   This token is HMAC-signed server-side with a secret + JWT jti.
 *   An attacker on evil.com:
 *     a) Cannot read the X-CSRF-Token response header (CORS blocks it)
 *     b) Cannot forge a valid HMAC without the server secret
 *     c) Cannot replay a token (it's session-bound via jti)
 *
 * Reference: OWASP CSRF Cheat Sheet — Signed Double-Submit Cookie
 */
let _csrfToken: string | null = null;

function getCsrfToken(): string | null {
  return _csrfToken;
}

function setCsrfToken(token: string | null): void {
  if (token) _csrfToken = token;
}

// P1.5: Cache language in module-level variable — avoids localStorage.getItem() on every request
//
// Reads STORAGE_KEYS.LANGUAGE ("scr_lang" — see i18n-provider.tsx, the only writer of this
// key). This used to read a bare "language" key that nothing in the app ever wrote, so
// cachedLanguage was permanently stuck on its "en" default and every request's
// Accept-Language header silently ignored the user's actual selected UI language — an
// Arabic-speaking user's server-localized error messages (e.g. via ILocalizer) would
// always come back in English regardless of their language preference.
// Sandboxed Studio documents have an opaque origin. Even reading the
// localStorage property throws before the isolated preview can mount.
function languageStorage(): Storage | undefined {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}
const browserStorage = languageStorage();
let cachedLanguage = browserStorage?.getItem(STORAGE_KEYS.LANGUAGE) ||
  (typeof document !== "undefined" && document.documentElement.lang === "ar" ? "ar" : "en");
if (browserStorage) {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEYS.LANGUAGE && e.newValue) cachedLanguage = e.newValue;
  });
  // Also intercept direct writes from same tab
  const originalSetItem = browserStorage.setItem;
  browserStorage.setItem = function (key: string, value: string) {
    originalSetItem.call(this, key, value);
    if (key === STORAGE_KEYS.LANGUAGE) cachedLanguage = value;
  };
}

/**
 * Builds runtime security and context headers shared by Axios interceptors
 * and keepalive fetch calls (e.g., beforeunload admin-settings flush).
 */
export function buildRequestSecurityHeaders(options?: {
  tenantContextId?: string | null;
  isMutating?: boolean;
  url?: string;
}): Record<string, string> {
  const headers: Record<string, string> = {
    "Accept-Language": cachedLanguage,
  };

  if (options?.tenantContextId) {
    headers["X-Tenant-Context"] = options.tenantContextId;
  }

  if (options?.isMutating) {
    headers["X-Request-Timestamp"] = Date.now().toString();
    headers["X-Request-Nonce"] = generateUUID();

    const csrfToken = getCsrfToken();
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  if (!String(options?.url ?? "").includes("/auth/sudo/")) {
    const sudoToken = useSudoStore.getState().getValidSudoToken();
    if (sudoToken) {
      headers["X-Sudo-Token"] = sudoToken;
    }
  }

  return headers;
}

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
  private axiosInstance: AxiosInstance;
  private axiosPublic: AxiosInstance;

  private refreshHandler: (() => Promise<string | null>) | null = null;
  private activeRefresh: {
    authGen: number;
    principalKey: string | null;
    queue: Array<{
      resolve: (token: string | null) => void;
      reject: (error: Error) => void;
    }>;
  } | null = null;

  // Retry configuration
  private readonly maxRetries = 3;
  private readonly retryDelayMs = 1000; // Base delay for exponential backoff
  private readonly retryableStatusCodes = [500, 502, 503, 504];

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

  constructor(baseUrl: string = process.env.NEXT_PUBLIC_API_URL || "/api") {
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
      withCredentials: !isExternalCustomDomain(), // omit 3rd-party cookies on external custom domains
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

    this.setupInterceptors();
  }

  private resolveRequestWithCredentials(url?: string): boolean {
    if (!isExternalCustomDomain()) {
      return true;
    }
    return Boolean(url && url.startsWith("/api/auth/session/"));
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors(): void {
    // Request interceptor - add auth token and tenant context
    this.axiosInstance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const trackedConfig = config as TrackedAuthRequestConfig;
        if (trackedConfig._authSessionGen === undefined) {
          trackedConfig._authSessionGen = getSessionAuthGeneration();
          trackedConfig._authPrincipalKey = getActivePrincipalKey();
        }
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

    // Response interceptor - capture CSRF token and handle 401
    this.axiosInstance.interceptors.response.use(
      (response) => {
        // S0.15: Capture fresh HMAC-signed CSRF token from every response.
        // Backend rotates it on every response; we always use the latest.
        const freshCsrfToken = response.headers["x-csrf-token"];
        if (freshCsrfToken) setCsrfToken(freshCsrfToken);

        appLogger.api(`Success: ${response.status}`);
        return response;
      },
      async (error: AxiosError) => {
        // Caller-initiated cancellation is control flow, not an API failure.
        // Preserve Axios's cancellation error for consumers and keep it out of
        // download-interception classification and global error logging.
        if (axios.isCancel(error) || error.config?.signal?.aborted) {
          return Promise.reject(error);
        }

        const originalRequest = error.config as TrackedAuthRequestConfig;

        // Handle 401 - attempt token refresh
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          const hasPrincipalBeenReplaced = (
            expectedPrincipal: string | null | undefined,
          ): boolean => {
            if (expectedPrincipal == null) return false;
            const currentPrincipal = getActivePrincipalKey();
            return currentPrincipal !== null && currentPrincipal !== expectedPrincipal;
          };

          const hasSessionChanged = (): boolean =>
            (originalRequest._authSessionGen !== undefined &&
              getSessionAuthGeneration() !== originalRequest._authSessionGen) ||
            hasPrincipalBeenReplaced(originalRequest._authPrincipalKey);

          if (hasSessionChanged()) {
            appLogger.auth(
              "Rejecting stale 401 without replay or logout because active session changed",
            );
            return Promise.reject(error);
          }

          // Retry only when the newer token originated from refresh coordination of THIS session.
          const activeToken = secureTokenService.getAccessToken();
          const sentToken =
            originalRequest.headers?.Authorization?.toString().replace(/^Bearer\s+/i, "") ?? "";
          if (
            activeToken &&
            activeToken !== sentToken &&
            activeToken === getLastCoordinatedRefreshToken() &&
            !hasPendingAdoptedPolicyVerification(activeToken)
          ) {
            appLogger.auth(
              "Newer coordinated token present in secureTokenService — retrying request immediately",
            );
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${activeToken}`;
            }
            return this.axiosInstance(originalRequest);
          }

          // Issue #8: DI timing race — if no refresh handler is wired yet,
          // just reject the promise instead of calling handleUnauthorized.
          // The route-guard will handle session restore.
          if (!this.refreshHandler) {
            appLogger.auth("No refresh handler set yet (DI timing race), rejecting request");
            return Promise.reject(error);
          }

          const active = this.activeRefresh;
          const activeMatchesSession =
            active !== null &&
            active.authGen === getSessionAuthGeneration() &&
            !hasPrincipalBeenReplaced(active.principalKey);
          if (active && activeMatchesSession) {
            // Queue this request onto the current session's active refresh flight
            return new Promise((resolve, reject) => {
              active.queue.push({ resolve, reject });
            }).then((token) => {
              if (hasSessionChanged()) {
                return Promise.reject(error);
              }
              if (token && originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              return this.axiosInstance(originalRequest);
            });
          }

          const refreshStartGen = getSessionAuthGeneration();
          const refreshStartPrincipal = getActivePrincipalKey();
          const flight = {
            authGen: refreshStartGen,
            principalKey: refreshStartPrincipal,
            queue: [] as Array<{
              resolve: (token: string | null) => void;
              reject: (error: Error) => void;
            }>,
          };
          this.activeRefresh = flight;

          const resolveFlightQueue = (token: string | null) => {
            const waiters = flight.queue.splice(0);
            waiters.forEach(({ resolve }) => resolve(token));
          };
          const rejectFlightQueue = (err: Error) => {
            const waiters = flight.queue.splice(0);
            waiters.forEach(({ reject }) => reject(err));
          };
          const didRefreshSessionChange = (): boolean =>
            hasSessionChanged() ||
            getSessionAuthGeneration() !== refreshStartGen ||
            hasPrincipalBeenReplaced(refreshStartPrincipal);

          try {
            const newToken = await this.refreshHandler();

            if (didRefreshSessionChange()) {
              appLogger.auth("Session superseded while refresh was in flight — aborting replay");
              rejectFlightQueue(error);
              return Promise.reject(error);
            }

            if (newToken) {
              appLogger.auth("Token refreshed successfully");
              // Retry queued requests
              resolveFlightQueue(newToken);

              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              return this.axiosInstance(originalRequest);
            }

            // A sibling tab may have published a compatible rotated token via BroadcastChannel.
            const siblingToken = secureTokenService.getAccessToken();
            const siblingPolicyPending = hasPendingAdoptedPolicyVerification(siblingToken);
            if (
              siblingToken &&
              siblingToken !== sentToken &&
              siblingToken === getLastCoordinatedRefreshToken() &&
              !siblingPolicyPending
            ) {
              appLogger.auth(
                "Retrying with verified sibling-tab refresh token after handler returned null",
              );
              resolveFlightQueue(siblingToken);
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${siblingToken}`;
              }
              return this.axiosInstance(originalRequest);
            }

            if (isLastRefreshFailureTransient() || siblingPolicyPending) {
              const outcome = getLastRefreshOutcome();
              const transientSource =
                outcome?.kind === "transient" && outcome.error !== undefined
                  ? outcome.error
                  : siblingPolicyPending
                    ? new Error("Session policy verification still pending")
                    : error;
              const transientErr = toTransientAuthRefreshError(transientSource);
              appLogger.warn(
                "Token refresh failed transiently (429/5xx/offline); preserving active session",
              );
              rejectFlightQueue(transientErr);
              return Promise.reject(transientErr);
            }

            // Authoritative terminal refresh failure
            rejectFlightQueue(new Error("Token refresh failed"));
            this.handleUnauthorized();
            return Promise.reject(error);
          } catch (refreshError) {
            if (isSupersededAuthFlightError(refreshError) || didRefreshSessionChange()) {
              rejectFlightQueue(refreshError as Error);
              return Promise.reject(refreshError);
            }

            const siblingToken = secureTokenService.getAccessToken();
            const siblingPolicyPending = hasPendingAdoptedPolicyVerification(siblingToken);
            if (
              siblingToken &&
              siblingToken !== sentToken &&
              siblingToken === getLastCoordinatedRefreshToken() &&
              !siblingPolicyPending
            ) {
              appLogger.auth("Retrying with verified sibling-tab refresh token after rejection");
              resolveFlightQueue(siblingToken);
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${siblingToken}`;
              }
              return this.axiosInstance(originalRequest);
            }

            if (
              isTransientAuthFailure(refreshError) ||
              isLastRefreshFailureTransient() ||
              siblingPolicyPending
            ) {
              const outcome = getLastRefreshOutcome();
              const transientSource = isTransientAuthFailure(refreshError)
                ? refreshError
                : outcome?.kind === "transient" && outcome.error !== undefined
                  ? outcome.error
                  : refreshError;
              const transientErr = toTransientAuthRefreshError(transientSource);
              appLogger.warn("Token refresh transiently failed; preserving active session");
              rejectFlightQueue(transientErr);
              return Promise.reject(transientErr);
            }

            appLogger.auth("Token refresh failed:", refreshError);
            rejectFlightQueue(refreshError as Error);
            this.handleUnauthorized();
            return Promise.reject(refreshError);
          } finally {
            if (this.activeRefresh === flight) {
              this.activeRefresh = null;
            }
          }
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

        await this.decodeBlobErrorResponse(error);

        // Handle 403 — three cases, checked in order:
        if (error.response?.status === 403) {
          const data = (error.response.data ?? {}) as {
            error?: string;
            errorCode?: string;
            message?: string;
          };

          // Case 1: Drill-down tenant-context checks (TenantContextMiddleware on the
          // backend) — always resolved by silently clearing the bad context, never a
          // hard redirect. TENANT_CONTEXT_FORBIDDEN/INVALID/OUT_OF_SCOPE are the three
          // codes that middleware can emit (see TenantContextMiddleware.cs).
          const tenantContextCodes = new Set([
            "TENANT_CONTEXT_FORBIDDEN",
            "TENANT_CONTEXT_INVALID",
            "TENANT_CONTEXT_OUT_OF_SCOPE",
          ]);
          if (data.error && tenantContextCodes.has(data.error)) {
            appLogger.warn(`Tenant context rejected (${data.error}) - clearing context`);
            this.setTenantContext(null);
            notifyTenantContextRejected();
            return Promise.reject(
              new Error(data.message || translateCore("errors.auth.tenantContextForbidden")),
            );
          }

          // Case 1b: Database / write-guard tenant isolation violation (TENANT_ISOLATION_VIOLATION).
          // Clear any stale drill-down X-Tenant-Context and reject with localized messaging.
          if (
            data.errorCode === ERROR_CODES.TENANT_ISOLATION_VIOLATION ||
            data.error === ERROR_CODES.TENANT_ISOLATION_VIOLATION
          ) {
            appLogger.warn(
              "Tenant isolation violation (TENANT_ISOLATION_VIOLATION) — clearing stale tenant context if present",
            );
            if (
              typeof window !== "undefined" &&
              sessionStorage.getItem(STORAGE_KEYS.tenant_context)
            ) {
              this.setTenantContext(null);
              notifyTenantContextRejected();
            } else if (this.tenantContextId) {
              this.setTenantContext(null);
              notifyTenantContextRejected();
            }
            const isolationError = new Error(
              translateCore("errors.auth.tenantIsolationViolation"),
            ) as Error & { details?: unknown; status?: number; code?: string };
            isolationError.details = error.response?.data ?? data;
            isolationError.status = 403;
            isolationError.code = ERROR_CODES.TENANT_ISOLATION_VIOLATION;
            return Promise.reject(isolationError);
          }

          // Case 2: A scoped, business-rule rejection from our own Result/Error
          // pipeline (see Core.Application.Common.ErrorResponse.FromError on the
          // backend). A response shaped this way carries `errorCode` because it
          // reached us through a controller action that ran and made a business
          // decision about THIS specific request/record — e.g. "you can't edit this
          // particular record because X" — not "you may not be on this page at all".
          // Show it inline; do not navigate the user away from what they were doing.
          // On-demand Step-Up Sudo interception: when backend rejects with Identity.SudoRequired,
          // prompt canonical SudoVerificationModal, acquire X-Sudo-Token, and replay seamlessly.
          const requestConfig = error.config as
            | (InternalAxiosRequestConfig & { _sudoRetry?: boolean })
            | undefined;
          if (
            (data.errorCode === "Identity.SudoRequired" ||
              data.errorCode === "Identity.SudoExpired" ||
              data.errorCode === "Identity.SudoSessionMismatch" ||
              data.errorCode === "Identity.SudoRevokedOrExpired" ||
              data.errorCode === "Identity.SudoPolicyDowngradeRefused" ||
              data.errorCode === "Identity.SudoTokenInvalid") &&
            requestConfig &&
            !requestConfig._sudoRetry &&
            !String(requestConfig.url ?? "").includes("/auth/sudo/")
          ) {
            requestConfig._sudoRetry = true;
            try {
              const freshSudoToken = await useSudoStore
                .getState()
                .requestElevation({ forceChallenge: true });
              if (requestConfig.headers) {
                if (freshSudoToken) {
                  requestConfig.headers["X-Sudo-Token"] = freshSudoToken;
                } else {
                  delete requestConfig.headers["X-Sudo-Token"];
                }
              }
              return this.axiosInstance(requestConfig);
            } catch (sudoErr) {
              const cancelError =
                sudoErr instanceof Error
                  ? sudoErr
                  : new Error(data.message || translateCore("errors.auth.forbidden"));
              (cancelError as Error & { details?: unknown; status?: number }).details =
                error.response?.data ?? data;
              (cancelError as Error & { details?: unknown; status?: number }).status = 403;
              return Promise.reject(cancelError);
            }
          }

          if (data.errorCode) {
            appLogger.warn(
              `Business-rule 403 (${data.errorCode}) — surfacing inline, not redirecting`,
            );
            // Attach the parsed body as `details`, exactly as every other rejection path in this
            // file does (the generic authenticated path and the public instance's, both below).
            //
            // WHY THIS MATTERS AND WHAT BREAKS WITHOUT IT: `IApiService` deliberately exposes no
            // HTTP status codes to callers, so `error.details` — the `ErrorResponse` body, carrying
            // both `statusCode` and `errorCode` — is the ONLY machine-readable classification a
            // caller ever gets. Rejecting with a bare `new Error(message)` here left the localized
            // server message as the sole signal, and a caller keying on a message works in English
            // and silently stops working in Arabic. So every structured business-rule 403 arrived
            // indistinguishable from an unclassifiable failure, and any caller wanting to branch on
            // one had nothing to branch on. Concretely, the entity-lookup picker classifies a 403
            // into a distinct "you do not have permission to view this type of record" state
            // (EntityLookupError) keyed on `details.errorCode` / `details.statusCode`; with the body
            // dropped, that state was correct code that could not be reached in production.
            const businessError = new Error(
              data.message || translateCore("errors.auth.forbidden"),
            ) as Error & { details?: unknown; status?: number };
            businessError.details = error.response?.data ?? data;
            businessError.status = 403;
            return Promise.reject(businessError);
          }

          // Case 3: No structured error body — a real authorization/permission failure
          // from the ASP.NET Core authorization middleware itself (a policy failure
          // before the request ever reached a controller action returns an empty
          // body), or a controller not yet migrated to ErrorResponse. Treated
          // conservatively as "you have no business being on this page" and hard
          // redirected, same as before.
          appLogger.warn(`API permission denied (403) on ${error.config?.url}`);
          const forbiddenError = new Error(
            data.message || translateCore("errors.auth.forbidden"),
          ) as Error & { details?: unknown; status?: number };
          forbiddenError.details = error.response?.data ?? data;
          forbiddenError.status = 403;
          return Promise.reject(forbiddenError);
        }

        // Log other errors
        const message = this.extractErrorMessage(error);
        const method = error.config?.method?.toUpperCase() ?? "GET";
        const url = error.config?.url ?? "unknown";
        appLogger.error(`API Error: ${message} (${method} ${url})`);
        const errObj = new Error(message) as any;
        errObj.details = error.response?.data;
        errObj.status = error.response?.status;
        errObj.code = error.code;
        const retryAfterMs = parseRetryAfterMs(error);
        if (retryAfterMs !== null) {
          errObj.retryAfterMs = retryAfterMs;
        }
        return Promise.reject(errObj);
      },
    );

    // Public instance - log requests and add Accept-Language
    this.axiosPublic.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      config.withCredentials = this.resolveRequestWithCredentials(config.url);
      if (
        (!config.timeout || config.timeout <= 0) &&
        /\/auth\/(?:admin|user)\/(?:refresh|principal)(?:\?|$)/i.test(config.url ?? "")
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
      // P1.5: Use cached language instead of reading localStorage per request
      config.headers["Accept-Language"] = cachedLanguage;

      appLogger.api(`${config.method?.toUpperCase()} ${config.url} (public)`);
      return config;
    });

    this.axiosPublic.interceptors.response.use(
      (response) => {
        // S0.15: Also capture CSRF token from public responses (e.g., login).
        // This seeds the token before any authenticated mutations.
        const freshCsrfToken = response.headers["x-csrf-token"];
        if (freshCsrfToken) setCsrfToken(freshCsrfToken);

        appLogger.api(`Success: ${response.status}`);
        return response;
      },
      async (error: AxiosError) => {
        if (axios.isCancel(error) || error.config?.signal?.aborted) {
          if (
            error.config?.signal?.aborted &&
            /\/auth\/(?:admin|user)\/(?:refresh|principal)(?:\?|$)/i.test(error.config?.url ?? "")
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

        await this.decodeBlobErrorResponse(error);

        const message = this.extractErrorMessage(error);
        appLogger.error(`API Error: ${message}`);
        const errObj = new Error(message) as any;
        errObj.details = error.response?.data;
        errObj.status = error.response?.status;
        errObj.code = error.code;
        const retryAfterMs = parseRetryAfterMs(error);
        if (retryAfterMs !== null) {
          errObj.retryAfterMs = retryAfterMs;
        }
        return Promise.reject(errObj);
      },
    );
  }

  /**
   * Decodes JSON or text error payloads returned as Blob when responseType is "blob".
   */
  private async decodeBlobErrorResponse(error: AxiosError): Promise<void> {
    const data = error.response?.data as unknown;
    if (!data || typeof Blob === "undefined" || !(data instanceof Blob)) {
      return;
    }
    if (typeof data.text !== "function") {
      return;
    }
    const headers = error.response?.headers as Record<string, unknown> | undefined;
    const contentType = String(headers?.["content-type"] ?? data.type ?? "").toLowerCase();
    if (
      contentType &&
      !contentType.includes("json") &&
      !contentType.includes("text") &&
      !contentType.includes("problem")
    ) {
      return;
    }
    try {
      const text = await data.text();
      if (!text || text.trim().length === 0) {
        return;
      }
      try {
        error.response!.data = JSON.parse(text);
      } catch {
        error.response!.data = text;
      }
    } catch {
      // Keep original Blob if text reading fails
    }
  }

  private async normalizeBlobRejection(error: unknown): Promise<unknown> {
    if (!error || typeof error !== "object") {
      return error;
    }
    const err = error as Error & {
      details?: unknown;
      response?: { status?: number; data?: unknown };
    };
    const candidate = err.details instanceof Blob ? err.details : err.response?.data;
    if (
      typeof Blob !== "undefined" &&
      candidate instanceof Blob &&
      typeof candidate.text === "function"
    ) {
      try {
        const text = await candidate.text();
        if (text && text.trim().length > 0) {
          let parsed: unknown = text;
          try {
            parsed = JSON.parse(text);
          } catch {
            // Preserve plain text body
          }
          if (err.details instanceof Blob) err.details = parsed;
          if (err.response && err.response.data instanceof Blob) err.response.data = parsed;
          const extracted = this.extractMessageFromPayload(parsed);
          if (extracted && (!err.message || /^HTTP \d+$/.test(err.message))) {
            err.message = extracted;
          }
        }
      } catch {
        // Ignore blob decoding error
      }
    }
    return error;
  }

  private extractMessageFromPayload(data: unknown): string | null {
    if (typeof data === "string" && data.trim() !== "") {
      return data;
    }
    if (typeof data === "object" && data !== null && !(data instanceof Blob)) {
      const obj = data as Record<string, unknown>;
      if (typeof obj.message === "string" && obj.message.trim() !== "") {
        return obj.message;
      }
      if (typeof obj.detail === "string" && obj.detail.trim() !== "") {
        return obj.detail;
      }
      if (typeof obj.error === "string" && obj.error.trim() !== "") {
        return obj.error;
      }
      if (Array.isArray(obj.errors)) {
        for (const item of obj.errors) {
          if (typeof item === "string" && item.trim() !== "") {
            return item;
          }
          if (typeof item === "object" && item !== null) {
            const rec = item as Record<string, unknown>;
            const msg = rec.message ?? rec.errorMessage ?? rec.description;
            if (typeof msg === "string" && msg.trim() !== "") {
              return msg;
            }
          }
        }
      } else if (obj.errors && typeof obj.errors === "object") {
        for (const val of Object.values(obj.errors as Record<string, unknown>)) {
          if (Array.isArray(val)) {
            const first = val.find((m) => typeof m === "string" && m.trim() !== "");
            if (first) return first;
          } else if (typeof val === "string" && val.trim() !== "") {
            return val;
          }
        }
      }
      if (typeof obj.title === "string" && obj.title.trim() !== "") {
        return obj.title;
      }
    }
    return null;
  }

  /**
   * Extract error message from Axios error
   */
  private extractErrorMessage(error: AxiosError): string {
    if (error.response?.data) {
      const extracted = this.extractMessageFromPayload(error.response.data);
      if (extracted) {
        return extracted;
      }
      return `HTTP ${error.response.status}`;
    }
    if (error.code === "ECONNABORTED") {
      return translateCore("errors.network.timeout");
    }
    if (error.code === "ERR_NETWORK") {
      return translateCore("errors.network.offline");
    }
    return error.message || translateCore("errors.network.unknown");
  }

  /**
   * Calculate delay for exponential backoff
   * @param attempt - Current retry attempt (0-indexed)
   * @returns Delay in milliseconds with jitter
   */
  private getRetryDelay(attempt: number): number {
    // Exponential backoff: 1s, 2s, 4s... with random jitter
    const exponentialDelay = this.retryDelayMs * Math.pow(2, attempt);
    const jitter = Math.random() * 500; // Add 0-500ms jitter
    return exponentialDelay + jitter;
  }

  /**
   * Check if error is retryable
   */
  private isRetryableError(error: unknown): boolean {
    if (typeof error !== "object" || error === null) {
      return false;
    }

    const requestError = error as {
      code?: unknown;
      status?: unknown;
      response?: { status?: unknown };
    };

    if (requestError.code === "ERR_NETWORK" || requestError.code === "ECONNABORTED") {
      return true; // Network errors are retryable
    }

    const status = requestError.response?.status ?? requestError.status;
    if (typeof status === "number" && this.retryableStatusCodes.includes(status)) {
      return true; // 5xx errors are retryable
    }
    return false;
  }

  /**
   * Sleep helper for retry delay
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Execute request with automatic retry on 5xx errors
   * Uses exponential backoff with jitter
   */
  private async withRetry<T>(
    requestFn: () => Promise<T>,
    retries: number = this.maxRetries,
  ): Promise<T> {
    const capturedGeneration = getSessionAuthGeneration();
    const capturedPrincipalKey = getActivePrincipalKey();
    const ensureInitiatingSessionActive = () => {
      if (
        getSessionAuthGeneration() !== capturedGeneration ||
        getActivePrincipalKey() !== capturedPrincipalKey
      ) {
        const supersededErr = new Error(
          "Request retry aborted because active auth session changed",
        ) as Error & {
          status: number;
          code: string;
          isSupersededAuthFlight: boolean;
        };
        supersededErr.status = 401;
        supersededErr.code = "SESSION_SUPERSEDED";
        supersededErr.isSupersededAuthFlight = true;
        throw supersededErr;
      }
    };
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) {
        ensureInitiatingSessionActive();
      }
      try {
        return await requestFn();
      } catch (error) {
        lastError = error as Error;

        if (this.isRetryableError(error) && attempt < retries) {
          ensureInitiatingSessionActive();
          const delay = Math.max(this.getRetryDelay(attempt), parseRetryAfterMs(error) ?? 0);
          appLogger.warn(
            `Request failed, retrying in ${Math.round(delay)}ms (attempt ${attempt + 1}/${retries})`,
          );
          await this.sleep(delay);
          ensureInitiatingSessionActive();
          continue;
        }

        // Non-retryable error or max retries reached
        throw error;
      }
    }

    throw lastError || new Error("Request failed after retries");
  }

  private getRequestHeaders(options?: MutationRequestOptions): Record<string, string> | undefined {
    if (!options) return undefined;

    const headers = { ...options.headers };
    const key = options.idempotencyKey?.trim();
    if (key) headers["Idempotency-Key"] = key;
    return Object.keys(headers).length > 0 ? headers : undefined;
  }

  private hasExplicitIdempotencyKey(options?: MutationRequestOptions): boolean {
    if (!options) return false;

    if (options.idempotencyKey?.trim()) return true;

    return Object.entries(this.getRequestHeaders(options) ?? {}).some(
      ([name, value]) => name.toLowerCase() === "idempotency-key" && value.trim().length > 0,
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

  /**
   * Build config with AbortSignal
   */
  private buildConfig(
    signal?: AbortSignal,
    params?: Record<string, unknown>,
    options?: MutationRequestOptions,
  ): AxiosRequestConfig {
    const config: AxiosRequestConfig = {};
    if (signal) {
      config.signal = signal;
    }
    if (params) {
      config.params = params;
    }
    const headers = this.getRequestHeaders(options);
    if (headers) {
      config.headers = headers;
    }
    return config;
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

  private extractHeaderValue(headers: unknown, name: string): string | undefined {
    if (!headers || typeof headers !== "object") return undefined;
    const record = headers as Record<string, unknown> & { get?: (key: string) => unknown };
    if (typeof record.get === "function") {
      const viaGetter = record.get(name);
      if (typeof viaGetter === "string" && viaGetter.trim()) {
        return viaGetter;
      }
    }
    const target = name.toLowerCase();
    for (const [key, value] of Object.entries(record)) {
      if (key.toLowerCase() === target && typeof value === "string" && value.trim()) {
        return value;
      }
    }
    return undefined;
  }

  private buildBlobDownloadResult(blob: Blob, headers: unknown): BlobDownloadResult {
    const disposition = this.extractHeaderValue(headers, "content-disposition");
    const parsedFilename = disposition ? parseContentDispositionFilename(disposition, "") : "";
    const contentType =
      this.extractHeaderValue(headers, "content-type")?.trim() || blob?.type || undefined;

    return {
      blob,
      filename: parsedFilename || undefined,
      contentType,
    };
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
    try {
      const response = await this.axiosInstance.get(endpoint, this.buildBlobAxiosConfig(config));
      return this.buildBlobDownloadResult(response.data as Blob, response.headers);
    } catch (error) {
      // Global detection: if the download was intercepted by an external
      // download manager (IDM, FDM, etc.), throw a typed error so callers
      // can treat it as success instead of failure.
      if (!config?.signal?.aborted && isExternalAbort(error)) {
        throw new DownloadInterceptedError();
      }
      throw await this.normalizeBlobRejection(error);
    }
  }

  async postBlobWithMeta(
    endpoint: string,
    data?: unknown,
    config?: BlobRequestConfig,
  ): Promise<BlobDownloadResult> {
    try {
      const response = await this.axiosInstance.post(
        endpoint,
        data,
        this.buildBlobAxiosConfig(config),
      );
      return this.buildBlobDownloadResult(response.data as Blob, response.headers);
    } catch (error) {
      if (!config?.signal?.aborted && isExternalAbort(error)) {
        throw new DownloadInterceptedError();
      }
      throw await this.normalizeBlobRejection(error);
    }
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
    return this.withRetry(() => this.get<T>(endpoint, params, signal));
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
    const retries = this.hasExplicitIdempotencyKey(options) ? this.maxRetries : 0;
    return this.withRetry(() => this.post<T>(endpoint, data, signal, options), retries);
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
    const retries = this.hasExplicitIdempotencyKey(options) ? this.maxRetries : 0;
    return this.withRetry(() => this.put<T>(endpoint, data, signal, options), retries);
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
    const response = await this.put<T>(endpoint, data, signal);

    // If 204 No Content, fetch updated data
    if (response == null || response === "") {
      appLogger.api("204 response, fetching updated data...");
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
