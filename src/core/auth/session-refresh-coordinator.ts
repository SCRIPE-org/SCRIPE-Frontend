/**
 * Cross-Tab Single-Flight Session Refresh Coordinator (`UX-DEC-03` / `REC-011`)
 *
 * Ensures concurrent refresh triggers within a tab and across same-origin browser tabs
 * serialize onto one exclusive refresh flight via Web Locks (`navigator.locks`) with
 * a bounded `localStorage` lease fallback + `BroadcastChannel` pre-flight token adoption.
 * Preserves strict zero server-side grace semantics: replay tokens are never sent twice.
 */

import { authBroadcast, type AuthBroadcastScope } from "@core/common/broadcast-auth";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import type { AuthFailureClassification } from "./auth-failure-classifier";

const REFRESH_LOCK_NAME = "scripe:auth:refresh";
const LEASE_STORAGE_KEY = "scr_auth_refresh_lease";
const DEFAULT_LEASE_TTL_MS = 12_000;
const LEASE_POLL_INTERVAL_MS = 25;

/** Recorded outcome of the latest refresh attempt for downstream 401/DI guards. */
export interface SessionRefreshOutcomeSnapshot {
  /** Outcome classification (`"ok"`, `"transient"`, or `"terminal_revoked"`). */
  readonly kind: "ok" | "transient" | "terminal_revoked";
  /** Detailed failure classification when `kind !== "ok"`. */
  readonly classification?: AuthFailureClassification;
  /** Original error instance when `kind !== "ok"`. */
  readonly error?: unknown;
  /** Epoch timestamp (ms) when recorded. */
  readonly timestamp: number;
}

/** Result returned by {@link coordinateSessionRefresh}. */
export type CoordinatedRefreshResult<TResult> =
  | { readonly source: "network"; readonly accessToken: string; readonly value: TResult }
  | { readonly source: "adopted_cross_tab"; readonly accessToken: string };

/** Dependency overrides exposed primarily for deterministic cross-tab unit testing. */
export interface CoordinateRefreshDeps<TResult> {
  /** Executes the network `POST /auth/.../refresh` request inside the exclusive lock. */
  executeRefresh: () => Promise<{ accessToken: string; value: TResult }>;
  /** Same-origin scope attached to outgoing `TOKEN_REFRESHED` broadcasts. */
  scope?: AuthBroadcastScope;
  /** Custom lock name override (defaults to `"scripe:auth:refresh"`). */
  lockName?: string;
  /** Lease TTL (ms) for the `localStorage` mutex fallback when `navigator.locks` is unavailable. */
  leaseTtlMs?: number;
}

interface BroadcastTokenSnapshot {
  accessToken: string;
  receivedAt: number;
}

const tabInstanceId =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2, 10)}`;

let inFlightPromise: Promise<CoordinatedRefreshResult<unknown>> | null = null;
let lastOutcome: SessionRefreshOutcomeSnapshot | null = null;
let lastBroadcastToken: BroadcastTokenSnapshot | null = null;
let lastBroadcastLogoutAt = 0;
let listenersAttached = false;
let unsubTokenRefreshListener: (() => void) | null = null;
let unsubLogoutListener: (() => void) | null = null;

function ensureBroadcastListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  if (typeof authBroadcast?.onTokenRefreshed === "function") {
    unsubTokenRefreshListener = authBroadcast.onTokenRefreshed((token) => {
      if (token) {
        lastBroadcastToken = { accessToken: token, receivedAt: Date.now() };
      }
    });
  }

  if (typeof authBroadcast?.onLogout === "function") {
    unsubLogoutListener = authBroadcast.onLogout(() => {
      lastBroadcastLogoutAt = Date.now();
      lastBroadcastToken = null;
    });
  }
}

function tryAdoptCrossTabToken(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
): string | null {
  if (lastBroadcastLogoutAt >= waitStartedAt) {
    return null;
  }

  if (
    lastBroadcastToken &&
    lastBroadcastToken.receivedAt >= waitStartedAt &&
    lastBroadcastToken.accessToken
  ) {
    return lastBroadcastToken.accessToken;
  }

  const activeToken = secureTokenService.getAccessToken();
  if (activeToken && activeToken !== tokenBeforeWait) {
    return activeToken;
  }

  return null;
}

function readActiveLease(): { owner: string; expiresAt: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LEASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { owner?: unknown; expiresAt?: unknown };
    if (typeof parsed.owner !== "string" || typeof parsed.expiresAt !== "number") {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      return null;
    }
    return { owner: parsed.owner, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

async function runWithLocalStorageLease<T>(leaseTtlMs: number, fn: () => Promise<T>): Promise<T> {
  if (typeof window === "undefined") {
    return fn();
  }

  const deadline = Date.now() + leaseTtlMs;
  const leaseId = `${tabInstanceId}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;

  while (Date.now() < deadline) {
    const current = readActiveLease();
    if (!current) {
      try {
        window.localStorage.setItem(
          LEASE_STORAGE_KEY,
          JSON.stringify({ owner: leaseId, expiresAt: Date.now() + leaseTtlMs }),
        );
        const confirmed = readActiveLease();
        if (confirmed?.owner === leaseId) {
          try {
            return await fn();
          } finally {
            const existing = readActiveLease();
            if (existing?.owner === leaseId) {
              window.localStorage.removeItem(LEASE_STORAGE_KEY);
            }
          }
        }
      } catch {
        // Storage unavailable (private mode / quota): fall back directly to local execution
        return fn();
      }
    }

    await new Promise<void>((resolve) => setTimeout(resolve, LEASE_POLL_INTERVAL_MS));
  }

  appLogger.warn("[SessionRefreshCoordinator] Lease acquisition timed out; executing refresh");
  return fn();
}

async function acquireExclusiveRefreshLock<T>(
  lockName: string,
  leaseTtlMs: number,
  fn: () => Promise<T>,
): Promise<T> {
  const lockManager =
    typeof navigator !== "undefined"
      ? (navigator as Navigator & { locks?: LockManager }).locks
      : undefined;

  if (lockManager && typeof lockManager.request === "function") {
    return lockManager.request(lockName, { mode: "exclusive" }, async () => fn());
  }

  return runWithLocalStorageLease(leaseTtlMs, fn);
}

/**
 * Coordinates a refresh cycle across both concurrent in-tab callers and same-origin
 * browser tabs so exactly one network refresh hits the backend per rotation epoch.
 */
export async function coordinateSessionRefresh<TResult>(
  deps: CoordinateRefreshDeps<TResult>,
): Promise<CoordinatedRefreshResult<TResult>> {
  ensureBroadcastListeners();

  if (inFlightPromise) {
    appLogger.auth("[SessionRefreshCoordinator] Joining existing in-tab refresh flight");
    return inFlightPromise as Promise<CoordinatedRefreshResult<TResult>>;
  }

  const lockName = deps.lockName ?? REFRESH_LOCK_NAME;
  const leaseTtlMs = deps.leaseTtlMs ?? DEFAULT_LEASE_TTL_MS;
  const tokenBeforeWait = secureTokenService.getAccessToken();
  const waitStartedAt = Date.now();

  const flight = acquireExclusiveRefreshLock<CoordinatedRefreshResult<TResult>>(
    lockName,
    leaseTtlMs,
    async () => {
      if (lastBroadcastLogoutAt >= waitStartedAt) {
        const revoked = new Error("Session terminated by sibling tab logout") as Error & {
          status?: number;
          code?: string;
        };
        revoked.status = 401;
        revoked.code = "SESSION_REVOKED";
        throw revoked;
      }

      const adopted = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt);
      if (adopted) {
        appLogger.auth("[SessionRefreshCoordinator] Adopted fresh cross-tab token inside lock");
        lastOutcome = { kind: "ok", timestamp: Date.now() };
        return { source: "adopted_cross_tab", accessToken: adopted };
      }

      const executed = await deps.executeRefresh();
      secureTokenService.setAccessToken(executed.accessToken);
      lastBroadcastToken = { accessToken: executed.accessToken, receivedAt: Date.now() };
      lastOutcome = { kind: "ok", timestamp: Date.now() };

      if (typeof authBroadcast?.broadcastTokenRefreshed === "function") {
        authBroadcast.broadcastTokenRefreshed(executed.accessToken, undefined, deps.scope);
      }

      return { source: "network", accessToken: executed.accessToken, value: executed.value };
    },
  );

  inFlightPromise = flight as Promise<CoordinatedRefreshResult<unknown>>;
  try {
    return await flight;
  } finally {
    if (inFlightPromise === flight) {
      inFlightPromise = null;
    }
  }
}

/** Records a successful session refresh or login/recovery outcome. */
export function recordRefreshSuccess(): void {
  lastOutcome = { kind: "ok", timestamp: Date.now() };
}

/** Records a failed refresh disposition so downstream interceptors avoid transient logouts. */
export function recordRefreshFailure(
  classification: AuthFailureClassification,
  error: unknown,
): void {
  lastOutcome = {
    kind: classification.kind,
    classification,
    error,
    timestamp: Date.now(),
  };
}

/** Returns the most recent recorded session refresh outcome, if any. */
export function getLastRefreshOutcome(): SessionRefreshOutcomeSnapshot | null {
  return lastOutcome;
}

/** Returns true when the latest refresh attempt failed due to a transient error. */
export function isLastRefreshFailureTransient(): boolean {
  return lastOutcome?.kind === "transient";
}

/** Resets coordinator state and storage lease; intended for logout cleanup and unit tests. */
export function resetSessionRefreshCoordinator(): void {
  inFlightPromise = null;
  lastOutcome = null;
  lastBroadcastToken = null;
  lastBroadcastLogoutAt = 0;
  listenersAttached = false;
  unsubTokenRefreshListener?.();
  unsubTokenRefreshListener = null;
  unsubLogoutListener?.();
  unsubLogoutListener = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LEASE_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}
