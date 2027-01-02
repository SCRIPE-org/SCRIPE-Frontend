"use client";

import { appLogger } from "@core/common/logger";
import { getActivePrincipalKey } from "@core/common/active-principal";
import { secureTokenService } from "@core/common/secure-token-service";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useSudoStore } from "@core/store/useSudoStore";
import {
  parseRetryAfterMs,
  TransientSessionRefreshError,
} from "@core/auth/auth-failure-classifier";
import { notifyTenantContextRejected } from "./tenant-context-reset";

const DEFAULT_RELAY_REFRESH_TIMEOUT_MS = 12_000;
const DEFAULT_RELAY_REQUEST_TIMEOUT_MS = 15_000;
const activeLogoutRelayPromises = new Set<Promise<void>>();

/** Serializes login session establishment behind any in-flight `/api/auth/session/logout` fetch so old Set-Cookie clears cannot clobber new sessions. */
async function waitForPendingRelayLogouts(signal?: AbortSignal): Promise<void> {
  if (activeLogoutRelayPromises.size === 0) return;
  const pending = Promise.allSettled(Array.from(activeLogoutRelayPromises));
  if (!signal) {
    await pending;
    return;
  }
  if (signal.aborted) {
    throw signal.reason ?? new DOMException("Aborted", "AbortError");
  }
  await new Promise<void>((resolve, reject) => {
    const onAbort = () => reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    void pending.finally(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    });
  });
}

/** Optional authentication, cancellation, & step-up sudo headers for custom-domain session relay calls. */
export interface CustomDomainRelayOptions {
  /** Forward active in-memory Bearer token (`Authorization`) on authenticated relay requests. */
  includeAuth?: boolean;
  /** Optional step-up Sudo ticket (`X-Sudo-Token`) for sudo-gated mutations. */
  sudoToken?: string | null;
  /** Optional external abort signal for bounding relay calls. */
  signal?: AbortSignal;
  /** Bounded execution deadline in milliseconds (defaults to 12s for refresh, 15s otherwise). */
  timeoutMs?: number;
  /** Internal retry guard preventing infinite step-up Sudo loops. */
  _sudoRetry?: boolean;
}

const AUTHENTICATED_ESTABLISH_MODES = new Set<string>([
  "force-change-password",
  "customer-account-force-change-password",
  "change-password",
  "impersonate",
  "stop-impersonation",
  "revoke-other-sessions",
]);

const SUDO_STEP_UP_ERROR_CODES = new Set<string>([
  "Identity.SudoRequired",
  "Identity.SudoExpired",
  "Identity.SudoSessionMismatch",
  "Identity.SudoRevokedOrExpired",
  "Identity.SudoPolicyDowngradeRefused",
  "Identity.SudoTokenInvalid",
]);

const TENANT_CONTEXT_REJECTION_CODES = new Set<string>([
  "TENANT_CONTEXT_FORBIDDEN",
  "TENANT_CONTEXT_INVALID",
  "TENANT_CONTEXT_OUT_OF_SCOPE",
  "TENANT_CONTEXT_AUTH_METHOD_FORBIDDEN",
  "TENANT_ISOLATION_VIOLATION",
]);

function readErrorCode(parsed: unknown): string | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.errorCode === "string" && obj.errorCode.trim()) return obj.errorCode.trim();
  if (typeof obj.error === "string" && TENANT_CONTEXT_REJECTION_CODES.has(obj.error.trim())) {
    return obj.error.trim();
  }
  if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) {
    const nested = (obj.data as Record<string, unknown>).errorCode;
    if (typeof nested === "string" && nested.trim()) return nested.trim();
  }
  return null;
}

function readTenantContextId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEYS.tenant_context);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as { id?: unknown };
    return typeof parsed?.id === "string" ? parsed.id : null;
  } catch {
    return null;
  }
}

function unwrapRelayPayload<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const clone = { ...(payload as Record<string, unknown>) };
    delete clone.refreshToken;
    delete clone.RefreshToken;
    if ("data" in clone && clone.data !== undefined && !("accessToken" in clone)) {
      return clone.data as T;
    }
    return clone as T;
  }
  return payload as T;
}

/**
 * Generates and binds a first-party `HttpOnly` SSO login CSRF nonce (`__Host-scripe_sso_nonce`)
 * on the active browser origin and returns its 43-char SHA-256 `browserBindingHash`.
 */
export async function bindSsoBrowserNonce(): Promise<string> {
  const response = await fetch("/api/auth/sso/bind", {
    method: "POST",
    credentials: "same-origin",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Failed to bind SSO login browser nonce (${response.status})`);
  }

  const data = (await response.json()) as { browserBindingHash?: unknown };
  if (typeof data?.browserBindingHash !== "string" || !data.browserBindingHash.trim()) {
    throw new Error("Invalid browserBindingHash returned from /api/auth/sso/bind");
  }
  return data.browserBindingHash.trim();
}

/**
 * Reads (and by default expires) the first-party SSO browser-binding nonce for canonical
 * origin callers before submitting `POST /api/v1/auth/sso/handoff`.
 */
export async function consumeSsoBrowserNonce(
  options: { clear?: boolean } = {},
): Promise<string | null> {
  try {
    const clear = options.clear !== false;
    const response = await fetch("/api/auth/sso/consume-binding", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ clear }),
    });
    if (!response.ok) {
      appLogger.warn(`Failed to consume SSO browser binding nonce (${response.status})`);
      return null;
    }
    const data = (await response.json()) as { browserBindingNonce?: unknown };
    return typeof data?.browserBindingNonce === "string" && data.browserBindingNonce.trim()
      ? data.browserBindingNonce.trim()
      : null;
  } catch (err) {
    appLogger.warn("Error consuming SSO browser binding nonce", err);
    return null;
  }
}

/**
 * Sends a same-origin session relay call through the Node first-party BFF micro-relay
 * (`/api/auth/session/{establish,refresh,logout}`) on verified external custom domains,
 * including automatic active Bearer/Sudo forwarding and one-shot `Identity.Sudo*` modal elevation.
 */
export async function postCustomDomainSessionRelay<T>(
  relayEndpoint:
    | "/api/auth/session/establish"
    | "/api/auth/session/refresh"
    | "/api/auth/session/logout",
  body: Record<string, unknown> = {},
  options: CustomDomainRelayOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const mode = typeof body.mode === "string" ? body.mode : "";
  const shouldAttachTenantContext =
    relayEndpoint === "/api/auth/session/establish" &&
    mode !== "stop-impersonation" &&
    AUTHENTICATED_ESTABLISH_MODES.has(mode);
  const tenantId = shouldAttachTenantContext ? readTenantContextId() : null;
  const requestPrincipalKey = getActivePrincipalKey();
  if (tenantId) {
    headers["X-Tenant-Context"] = tenantId;
  }

  const shouldAttachAuth =
    options.includeAuth === true ||
    (options.includeAuth !== false &&
      (relayEndpoint === "/api/auth/session/logout" || AUTHENTICATED_ESTABLISH_MODES.has(mode)));
  if (shouldAttachAuth) {
    const accessToken = secureTokenService.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  const effectiveSudo =
    (typeof options.sudoToken === "string" && options.sudoToken.trim()) ||
    (shouldAttachAuth ? useSudoStore.getState().getValidSudoToken() : null);
  if (effectiveSudo) {
    headers["X-Sudo-Token"] = effectiveSudo;
  }

  const timeoutMs =
    options.timeoutMs ??
    (relayEndpoint === "/api/auth/session/refresh"
      ? DEFAULT_RELAY_REFRESH_TIMEOUT_MS
      : DEFAULT_RELAY_REQUEST_TIMEOUT_MS);
  if (relayEndpoint === "/api/auth/session/establish" && !AUTHENTICATED_ESTABLISH_MODES.has(mode)) {
    await waitForPendingRelayLogouts(options.signal);
  }

  const controller = new AbortController();
  let didTimeout = false;
  const externalSignal = options.signal;
  const handleExternalAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener("abort", handleExternalAbort, { once: true });
    }
  }
  const timeoutId = setTimeout(() => {
    didTimeout = true;
    controller.abort(new DOMException("Session relay request timed out", "AbortError"));
  }, timeoutMs);
  (timeoutId as { unref?: () => void }).unref?.();

  const logoutRef: { settle?: () => void; promise?: Promise<void> } = {};
  if (relayEndpoint === "/api/auth/session/logout") {
    logoutRef.promise = new Promise<void>((resolve) => {
      logoutRef.settle = resolve;
    });
    activeLogoutRelayPromises.add(logoutRef.promise);
  }

  let response: Response;
  let text: string;
  try {
    response = await fetch(relayEndpoint, {
      method: "POST",
      credentials: "same-origin",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    if (didTimeout || (externalSignal?.aborted && relayEndpoint === "/api/auth/session/refresh")) {
      throw new TransientSessionRefreshError("Session relay request timed out", {
        code: "ECONNABORTED",
        cause: error,
      });
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener("abort", handleExternalAbort);
    if (logoutRef.promise) {
      activeLogoutRelayPromises.delete(logoutRef.promise);
      logoutRef.settle?.();
    }
  }
  let parsed: unknown = {};
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { message: text };
    }
  }

  if (!response.ok) {
    const errRecord =
      parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    const message =
      (typeof errRecord.message === "string" && errRecord.message) ||
      (typeof errRecord.title === "string" && errRecord.title) ||
      (typeof errRecord.error === "string" && errRecord.error) ||
      `Session relay request failed (${response.status})`;

    const errorCode = readErrorCode(parsed);
    if (
      response.status === 403 &&
      errorCode &&
      SUDO_STEP_UP_ERROR_CODES.has(errorCode) &&
      !options._sudoRetry
    ) {
      try {
        const freshSudoToken = await useSudoStore
          .getState()
          .requestElevation({ forceChallenge: true });
        return postCustomDomainSessionRelay<T>(relayEndpoint, body, {
          ...options,
          sudoToken: freshSudoToken,
          _sudoRetry: true,
        });
      } catch (sudoErr) {
        const cancelError = sudoErr instanceof Error ? sudoErr : new Error(message);
        (cancelError as Error & { details?: unknown; status?: number }).details = parsed;
        (cancelError as Error & { details?: unknown; status?: number }).status = 403;
        throw cancelError;
      }
    }

    if (
      response.status === 403 &&
      errorCode &&
      TENANT_CONTEXT_REJECTION_CODES.has(errorCode) &&
      Boolean(tenantId) &&
      readTenantContextId() === tenantId &&
      getActivePrincipalKey() === requestPrincipalKey
    ) {
      notifyTenantContextRejected();
    }

    appLogger.warn(`Session relay error on ${relayEndpoint}: ${message}`);
    const err = new Error(message) as Error & {
      status?: number;
      code?: string;
      details?: unknown;
      retryAfterMs?: number;
    };
    err.status = response.status;
    if (errorCode) {
      err.code = errorCode;
    }
    err.details = parsed;
    const retryAfterHeader = response.headers.get("retry-after");
    const retryAfterMs = parseRetryAfterMs({
      ...(retryAfterHeader ? { retryAfter: retryAfterHeader } : {}),
      details: parsed,
    });
    if (retryAfterMs !== null) {
      err.retryAfterMs = retryAfterMs;
    }
    throw err;
  }

  return unwrapRelayPayload<T>(parsed);
}
