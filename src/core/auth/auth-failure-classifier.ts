/**
 * Session Refresh & Auth Failure Classifier (`UX-DEC-03`)
 *
 * Distinguishes authoritative session revocations (`401` / replay / revoked / invalid token)
 * from transient availability errors (`429` w/ `Retry-After`, `5xx`, offline, timeout, network)
 * so temporary disruptions never wipe localStorage or evict active sessions.
 */

import { ERROR_CODES } from "@core/common/error-handler";

/** Machine-readable failure disposition governing session termination vs recovery. */
export type AuthSessionFailureKind = "terminal_revoked" | "transient";

/** Detailed failure cause for telemetry and SessionRecoveryView UX hints. */
export type AuthSessionFailureReason =
  | "unauthorized"
  | "revoked"
  | "rate_limited"
  | "server_error"
  | "offline"
  | "network";

/** Structured failure classification returned by {@link classifyAuthSessionFailure}. */
export interface AuthFailureClassification {
  /** Authoritative `"terminal_revoked"` clears session; `"transient"` preserves session for retry. */
  readonly kind: AuthSessionFailureKind;
  /** Specific normalized reason explaining why the refresh or principal check failed. */
  readonly reason: AuthSessionFailureReason;
  /** HTTP status code if available, otherwise `null`. */
  readonly status: number | null;
  /** Backend/transport error code if available, otherwise `null`. */
  readonly code: string | null;
  /** Optional server-advised delay in milliseconds (e.g., from `429 Retry-After`). */
  readonly retryAfterMs: number | null;
  /** True when the failure occurred while browser connectivity appeared offline. */
  readonly isOffline: boolean;
}

const TERMINAL_AUTH_CODES = new Set<string>([
  ERROR_CODES.AUTH_TOKEN_EXPIRED,
  ERROR_CODES.AUTH_UNAUTHORIZED,
  ERROR_CODES.AUTH_FORBIDDEN,
  ERROR_CODES.TENANT_ISOLATION_VIOLATION,
  "AUTH_INVALID_REFRESH_TOKEN",
  "SESSION_INVALID_TOKEN",
  "SESSION_REVOKED",
  "SESSION_EXPIRED",
  "REFRESH_TOKEN_REUSED",
  "REFRESH_TOKEN_REVOKED",
  "ACCOUNT_DISABLED",
  "ACCOUNT_LOCKED",
]);

const TRANSIENT_STATUS_CODES = new Set<number>([
  408, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524,
]);

const TRANSIENT_NETWORK_CODES = new Set<string>([
  "ERR_NETWORK",
  "ECONNABORTED",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ECONNRESET",
  "ERR_INTERNET_DISCONNECTED",
  "NETWORK_TIMEOUT",
  "NETWORK_CONNECTION_FAILED",
  "NETWORK_SERVER_ERROR",
]);

/**
 * Error wrapper marking a transient session refresh / bootstrap failure while
 * preserving original HTTP status, error code, and parsed `Retry-After` delay.
 */
export class TransientSessionRefreshError extends Error {
  /** Marker identifying recoverable transient session failures across DI boundaries. */
  public readonly isTransientAuthError = true;
  /** HTTP status code (`429`, `5xx`, `408`) when available. */
  public readonly status: number | undefined;
  /** Network or backend error code when available. */
  public readonly code: string | undefined;
  /** Normalized `Retry-After` backoff duration in milliseconds. */
  public readonly retryAfterMs: number | null;
  /** True when network offline state contributed to the failure. */
  public readonly isOffline: boolean;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      retryAfterMs?: number | null;
      isOffline?: boolean;
      cause?: unknown;
    } = {},
  ) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "TransientSessionRefreshError";
    this.status = options.status;
    this.code = options.code;
    this.retryAfterMs = options.retryAfterMs ?? null;
    this.isOffline = Boolean(options.isOffline);
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readNumericProp(obj: Record<string, unknown> | null, key: string): number | null {
  if (!obj) return null;
  const val = obj[key];
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function readStringProp(obj: Record<string, unknown> | null, key: string): string | null {
  if (!obj) return null;
  const val = obj[key];
  return typeof val === "string" && val.trim() ? val.trim() : null;
}

/**
 * Extracts `Retry-After` delay in milliseconds from headers or structured API details,
 * clamped safely between `0ms` and `120_000ms`.
 */
export function parseRetryAfterMs(error: unknown): number | null {
  const rec = asRecord(error);
  if (!rec) return null;

  const directMs = readNumericProp(rec, "retryAfterMs");
  if (directMs !== null && directMs >= 0) {
    return Math.min(directMs, 120_000);
  }

  const details = asRecord(rec.details);
  const detailsSeconds = readNumericProp(details, "retryAfterSeconds");
  if (detailsSeconds !== null && detailsSeconds >= 0) {
    return Math.min(detailsSeconds * 1000, 120_000);
  }

  const response = asRecord(rec.response);
  const headers = asRecord(response?.headers) ?? asRecord(rec.headers);
  const rawHeader =
    readStringProp(headers, "retry-after") ??
    readStringProp(headers, "Retry-After") ??
    readStringProp(rec, "retryAfter");
  if (!rawHeader) return null;

  const numericSeconds = Number(rawHeader);
  if (Number.isFinite(numericSeconds) && numericSeconds >= 0) {
    return Math.min(numericSeconds * 1000, 120_000);
  }

  const targetDateMs = Date.parse(rawHeader);
  if (!Number.isNaN(targetDateMs)) {
    return Math.max(0, Math.min(targetDateMs - Date.now(), 120_000));
  }
  return null;
}

function makeClassification(
  kind: AuthSessionFailureKind,
  reason: AuthSessionFailureReason,
  status: number | null,
  code: string | null,
  retryAfterMs: number | null,
  isOffline: boolean,
): AuthFailureClassification {
  return { kind, reason, status, code, retryAfterMs, isOffline };
}

/**
 * Classifies a refresh or principal-bootstrap failure into authoritative revocation
 * (`"terminal_revoked"`) vs recoverable temporary failure (`"transient"`).
 */
export function classifyAuthSessionFailure(error: unknown): AuthFailureClassification {
  const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
  const rec = asRecord(error);
  const details = asRecord(rec?.details);
  const response = asRecord(rec?.response);

  const status =
    readNumericProp(rec, "status") ??
    readNumericProp(rec, "statusCode") ??
    readNumericProp(response, "status") ??
    readNumericProp(details, "statusCode") ??
    readNumericProp(details, "status");

  const code =
    readStringProp(rec, "code") ??
    readStringProp(details, "errorCode") ??
    readStringProp(details, "error") ??
    readStringProp(rec, "errorCode");

  const retryAfterMs = parseRetryAfterMs(error);

  if (rec?.isTerminalAuthFailure === true || status === 401) {
    return makeClassification(
      "terminal_revoked",
      "unauthorized",
      status ?? 401,
      code,
      null,
      browserOffline,
    );
  }

  if (code && TERMINAL_AUTH_CODES.has(code)) {
    return makeClassification("terminal_revoked", "revoked", status, code, null, browserOffline);
  }

  if (status === 403) {
    return makeClassification("terminal_revoked", "revoked", 403, code, null, browserOffline);
  }

  if (status === 429) {
    return makeClassification("transient", "rate_limited", 429, code, retryAfterMs, browserOffline);
  }

  if (status !== null && (TRANSIENT_STATUS_CODES.has(status) || (status >= 500 && status <= 599))) {
    return makeClassification(
      "transient",
      "server_error",
      status,
      code,
      retryAfterMs,
      browserOffline,
    );
  }

  const isTransientFlag =
    rec?.isTransientAuthError === true || error instanceof TransientSessionRefreshError;
  const hasTransientCode = code !== null && TRANSIENT_NETWORK_CODES.has(code);
  const hasUnansweredRequest = status === null && rec?.request !== undefined && response === null;
  const isFetchTypeError =
    error instanceof TypeError &&
    /failed to fetch|networkerror|load failed|network request failed/i.test(error.message);

  if (
    isTransientFlag ||
    hasTransientCode ||
    hasUnansweredRequest ||
    isFetchTypeError ||
    browserOffline
  ) {
    return makeClassification(
      "transient",
      browserOffline ? "offline" : "network",
      status,
      code,
      retryAfterMs,
      browserOffline,
    );
  }

  return makeClassification("terminal_revoked", "revoked", status, code, null, browserOffline);
}

/**
 * Convenience predicate returning true strictly for recoverable transient auth/network errors.
 */
export function isTransientAuthFailure(error: unknown): boolean {
  return classifyAuthSessionFailure(error).kind === "transient";
}

/**
 * Wraps a transient auth refresh error into {@link TransientSessionRefreshError} without
 * erasing its original HTTP status, error code, or `Retry-After` guidance.
 */
export function toTransientAuthRefreshError(error: unknown): TransientSessionRefreshError {
  if (error instanceof TransientSessionRefreshError) {
    return error;
  }
  const classification = classifyAuthSessionFailure(error);
  const message =
    error instanceof Error && error.message
      ? error.message
      : "Temporary error refreshing session. Please try again.";
  return new TransientSessionRefreshError(message, {
    status: classification.status ?? undefined,
    code: classification.code ?? undefined,
    retryAfterMs: classification.retryAfterMs,
    isOffline: classification.isOffline,
    cause: error,
  });
}
