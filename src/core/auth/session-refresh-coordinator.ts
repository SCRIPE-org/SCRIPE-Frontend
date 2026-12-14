/**
 * Cross-Tab Single-Flight Session Refresh Coordinator (`UX-DEC-03` / `REC-011`)
 *
 * Ensures concurrent refresh triggers within a tab and across same-origin browser tabs
 * serialize onto one exclusive refresh flight via Web Locks / bounded storage lease
 * and adopt sibling-tab tokens over `BroadcastChannel`.
 */

import { authBroadcast, type AuthBroadcastScope } from "@core/common/broadcast-auth";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import type { AuthFailureClassification } from "./auth-failure-classifier";
import {
  acquireExclusiveRefreshLock,
  clearRefreshLockAndEpochStorage,
  hasRecentSiblingEpoch,
  writeRefreshEpoch,
} from "./refresh-lock-storage";

const REFRESH_LOCK_NAME = "scripe:auth:refresh";
const DEFAULT_LEASE_TTL_MS = 12_000;
const CROSS_TAB_BROADCAST_GRACE_MS = 250;

/** Recorded outcome of the latest refresh attempt for downstream 401/DI guards. */
export interface SessionRefreshOutcomeSnapshot {
  readonly kind: "ok" | "transient" | "terminal_revoked";
  readonly classification?: AuthFailureClassification;
  readonly error?: unknown;
  readonly timestamp: number;
}

/** Result returned by {@link coordinateSessionRefresh}. */
export type CoordinatedRefreshResult<TResult> =
  | { readonly source: "network"; readonly accessToken: string; readonly value: TResult }
  | { readonly source: "adopted_cross_tab"; readonly accessToken: string };

/** Dependency overrides exposed primarily for deterministic cross-tab unit testing. */
export interface CoordinateRefreshDeps<TResult> {
  executeRefresh: () => Promise<{ accessToken: string; value: TResult }>;
  scope?: AuthBroadcastScope;
  lockName?: string;
  leaseTtlMs?: number;
  broadcastGraceMs?: number;
}

const tabInstanceId =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2, 10)}`;

let inFlightPromise: Promise<CoordinatedRefreshResult<unknown>> | null = null;
let lastOutcome: SessionRefreshOutcomeSnapshot | null = null;
let lastBroadcastToken: { accessToken: string; receivedAt: number } | null = null;
let lastBroadcastLogoutAt = 0;
let unsubTokenRefreshListener: (() => void) | null = null;
let unsubLogoutListener: (() => void) | null = null;
const pendingWakeups = new Set<() => void>();

function notifyPendingWakeups(): void {
  for (const wake of pendingWakeups) wake();
}

function ensureBroadcastListeners(): void {
  if (unsubTokenRefreshListener || unsubLogoutListener) return;
  if (typeof authBroadcast?.onTokenRefreshed === "function") {
    unsubTokenRefreshListener = authBroadcast.onTokenRefreshed((token) => {
      if (token) {
        lastBroadcastToken = { accessToken: token, receivedAt: Date.now() };
        notifyPendingWakeups();
      }
    });
  }
  if (typeof authBroadcast?.onLogout === "function") {
    unsubLogoutListener = authBroadcast.onLogout(() => {
      lastBroadcastLogoutAt = Date.now();
      lastBroadcastToken = null;
      notifyPendingWakeups();
    });
  }
}

function createSessionRevokedError(): Error & { status: number; code: string } {
  const err = new Error("Session terminated by sibling tab logout") as Error & {
    status: number;
    code: string;
  };
  err.status = 401;
  err.code = "SESSION_REVOKED";
  return err;
}

function tryAdoptCrossTabToken(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
): string | null {
  if (lastBroadcastLogoutAt >= waitStartedAt) return null;
  if (
    lastBroadcastToken &&
    lastBroadcastToken.receivedAt >= waitStartedAt &&
    lastBroadcastToken.accessToken
  ) {
    return lastBroadcastToken.accessToken;
  }
  const activeToken = secureTokenService.getAccessToken();
  return activeToken && activeToken !== tokenBeforeWait ? activeToken : null;
}

async function waitForPendingCrossTabBroadcast(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
  graceMs: number,
): Promise<
  { status: "adopted"; accessToken: string } | { status: "logout" } | { status: "timeout" }
> {
  if (lastBroadcastLogoutAt >= waitStartedAt) return { status: "logout" };
  const immediate = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt);
  if (immediate) return { status: "adopted", accessToken: immediate };
  if (graceMs <= 0) return { status: "timeout" };

  return new Promise((resolve) => {
    let settled = false;
    const finish = (
      outcome:
        | { status: "adopted"; accessToken: string }
        | { status: "logout" }
        | { status: "timeout" },
    ) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      pendingWakeups.delete(check);
      resolve(outcome);
    };
    const check = () => {
      if (lastBroadcastLogoutAt >= waitStartedAt) {
        finish({ status: "logout" });
        return;
      }
      const token = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt);
      if (token) finish({ status: "adopted", accessToken: token });
    };
    const timer = setTimeout(() => finish({ status: "timeout" }), graceMs);
    pendingWakeups.add(check);
    check();
  });
}

/**
 * Coordinates a refresh cycle across in-tab callers and same-origin tabs so at most
 * one network refresh runs per rotation epoch under strict zero-grace rules.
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
  const graceMs = deps.broadcastGraceMs ?? CROSS_TAB_BROADCAST_GRACE_MS;
  const tokenBeforeWait = secureTokenService.getAccessToken();
  const waitStartedAt = Date.now();

  const flight = acquireExclusiveRefreshLock<CoordinatedRefreshResult<TResult>>(
    lockName,
    tabInstanceId,
    leaseTtlMs,
    async () => {
      if (lastBroadcastLogoutAt >= waitStartedAt) throw createSessionRevokedError();

      const adopted = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt);
      if (adopted) {
        appLogger.auth("[SessionRefreshCoordinator] Adopted fresh cross-tab token inside lock");
        lastOutcome = { kind: "ok", timestamp: Date.now() };
        return { source: "adopted_cross_tab", accessToken: adopted };
      }

      if (hasRecentSiblingEpoch(waitStartedAt, tabInstanceId)) {
        const waited = await waitForPendingCrossTabBroadcast(
          tokenBeforeWait,
          waitStartedAt,
          graceMs,
        );
        if (waited.status === "logout") throw createSessionRevokedError();
        if (waited.status === "adopted") {
          appLogger.auth(
            "[SessionRefreshCoordinator] Adopted delayed cross-tab broadcast via epoch guard",
          );
          lastOutcome = { kind: "ok", timestamp: Date.now() };
          return { source: "adopted_cross_tab", accessToken: waited.accessToken };
        }
      }

      const executed = await deps.executeRefresh();
      const completedAt = Date.now();
      secureTokenService.setAccessToken(executed.accessToken);
      lastBroadcastToken = { accessToken: executed.accessToken, receivedAt: completedAt };
      lastOutcome = { kind: "ok", timestamp: completedAt };
      writeRefreshEpoch(completedAt, tabInstanceId);
      authBroadcast?.broadcastTokenRefreshed?.(executed.accessToken, undefined, deps.scope);
      return { source: "network", accessToken: executed.accessToken, value: executed.value };
    },
  );

  inFlightPromise = flight as Promise<CoordinatedRefreshResult<unknown>>;
  try {
    return await flight;
  } finally {
    if (inFlightPromise === flight) inFlightPromise = null;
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
  lastOutcome = { kind: classification.kind, classification, error, timestamp: Date.now() };
}

/** Returns the most recent recorded session refresh outcome, if any. */
export function getLastRefreshOutcome(): SessionRefreshOutcomeSnapshot | null {
  return lastOutcome;
}

/** Returns true when the latest refresh attempt failed due to a transient error. */
export function isLastRefreshFailureTransient(): boolean {
  return lastOutcome?.kind === "transient";
}

/** Resets coordinator state and storage lease/epoch markers for logout or unit tests. */
export function resetSessionRefreshCoordinator(): void {
  inFlightPromise = null;
  lastOutcome = null;
  lastBroadcastToken = null;
  lastBroadcastLogoutAt = 0;
  pendingWakeups.clear();
  unsubTokenRefreshListener?.();
  unsubTokenRefreshListener = null;
  unsubLogoutListener?.();
  unsubLogoutListener = null;
  clearRefreshLockAndEpochStorage();
}
