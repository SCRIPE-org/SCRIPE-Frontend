import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { appLogger } from "@core/common/logger";
import { ERROR_CODES } from "@core/common/error-handler";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { translateCore } from "@core/common/i18n-outside-react";
import { useSudoStore } from "@core/store/useSudoStore";
import { notifyTenantContextRejected } from "../tenant-context-reset";
export async function handleForbidden(
  error: AxiosError,
  client: AxiosInstance,
  tenantContextId: string | null,
  clearTenant: () => void,
) {
  const data = (error.response?.data ?? {}) as {
    error?: string;
    errorCode?: string;
    message?: string;
  };

  // Case 1: Drill-down tenant-context checks (TenantContextMiddleware on the
  // backend) — always resolved by silently clearing the bad context, never a
  // hard redirect. TENANT_CONTEXT_FORBIDDEN/INVALID/OUT_OF_SCOPE/AUTH_METHOD_FORBIDDEN
  // are emitted by TenantContextMiddleware.cs.
  const tenantContextCodes = new Set([
    "TENANT_CONTEXT_FORBIDDEN",
    "TENANT_CONTEXT_INVALID",
    "TENANT_CONTEXT_OUT_OF_SCOPE",
    "TENANT_CONTEXT_AUTH_METHOD_FORBIDDEN",
  ]);
  const rejectedContextCode =
    (data.error && tenantContextCodes.has(data.error) ? data.error : null) ??
    (data.errorCode && tenantContextCodes.has(data.errorCode) ? data.errorCode : null);
  if (rejectedContextCode) {
    appLogger.warn(`Tenant context rejected (${rejectedContextCode}) - clearing context`);
    clearTenant();
    notifyTenantContextRejected();
    const ctxError = new Error(
      data.message || translateCore("errors.auth.tenantContextForbidden"),
    ) as Error & { details?: unknown; status?: number; code?: string };
    ctxError.details = error.response?.data ?? data;
    ctxError.status = 403;
    ctxError.code = rejectedContextCode;
    return Promise.reject(ctxError);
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
    let hasContext = Boolean(tenantContextId);
    if (!hasContext && typeof window !== "undefined") {
      try {
        hasContext = Boolean(window.sessionStorage.getItem(STORAGE_KEYS.tenant_context));
      } catch {
        // An inaccessible storage hint cannot establish an active workspace.
      }
    }
    if (hasContext) {
      clearTenant();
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
      return client(requestConfig);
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
    appLogger.warn(`Business-rule 403 (${data.errorCode}) — surfacing inline, not redirecting`);
    // Preserve the structured details and code for callers that classify business failures.
    const businessError = new Error(
      data.message || translateCore("errors.auth.forbidden"),
    ) as Error & { details?: unknown; status?: number; code?: string };
    businessError.details = error.response?.data ?? data;
    businessError.status = 403;
    businessError.code = data.errorCode;
    return Promise.reject(businessError);
  }

  // Leave navigation decisions to the caller.
  appLogger.warn(`API permission denied (403) on ${error.config?.url}`);
  const forbiddenError = new Error(
    data.message || translateCore("errors.auth.forbidden"),
  ) as Error & { details?: unknown; status?: number };
  forbiddenError.details = error.response?.data ?? data;
  forbiddenError.status = 403;
  return Promise.reject(forbiddenError);
}
