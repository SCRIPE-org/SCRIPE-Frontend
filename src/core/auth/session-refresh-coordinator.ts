/**
 * Cross-Tab Single-Flight Session Refresh Coordinator (`UX-DEC-03` / `REC-011`)
 *
 * Ensures concurrent refresh triggers within a tab and across same-origin browser tabs
 * serialize onto one exclusive refresh flight via Web Locks / bounded storage lease
 * and adopt sibling-tab tokens over `BroadcastChannel`.
 */

import {
  authBroadcast,
  type AuthBroadcastScope,
  type AuthSessionPolicySnapshot,
} from "@core/common/broadcast-auth";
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
  | {
      readonly source: "adopted_cross_tab";
      readonly accessToken: string;
      readonly sessionPolicy?: AuthSessionPolicySnapshot;
    };

/** Dependency overrides exposed primarily for deterministic cross-tab unit testing. */
export interface CoordinateRefreshDeps<TResult> {
  executeRefresh: () => Promise<{
    accessToken: string;
    value: TResult;
    sessionPolicy?: AuthSessionPolicySnapshot;
  }>;
  scope?: AuthBroadcastScope;
  lockName?: string;
  leaseTtlMs?: number;
  broadcastGraceMs?: number;
}

const tabInstanceId =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2, 10)}`;

interface RecordedBroadcastToken {
  accessToken: string;
  receivedAt: number;
  scope?: AuthBroadcastScope;
  sessionPolicy?: AuthSessionPolicySnapshot;
}

let sessionGeneration = 0;
let inFlightPromise: Promise<CoordinatedRefreshResult<unknown>> | null = null;
let inFlightGeneration: number | null = null;
let lastOutcome: SessionRefreshOutcomeSnapshot | null = null;
let lastBroadcastToken: RecordedBroadcastToken | null = null;
let lastCoordinatedRefreshToken: string | null = null;
let lastBroadcastLogoutAt = 0;
let unsubTokenRefreshListener: (() => void) | null = null;
let unsubLogoutListener: (() => void) | null = null;
const pendingWakeups = new Set<() => void>();

function notifyPendingWakeups(): void {
  for (const wake of pendingWakeups) wake();
}

function areScopesCompatible(a?: AuthBroadcastScope, b?: AuthBroadcastScope): boolean {
  if (!a || !b) return true;
  if (a.origin && b.origin && a.origin !== b.origin) return false;
  if (a.tenantId && b.tenantId && a.tenantId !== b.tenantId) return false;
  if (a.tenantCode && b.tenantCode && a.tenantCode.toUpperCase() !== b.tenantCode.toUpperCase()) {
    return false;
  }
  if (
    a.principalUsername &&
    b.principalUsername &&
    a.principalUsername.toLowerCase() !== b.principalUsername.toLowerCase()
  ) {
    return false;
  }
  if (
    !a.principalUsername &&
    !b.principalUsername &&
    a.principalId &&
    b.principalId &&
    a.principalId !== b.principalId
  ) {
    return false;
  }
  return true;
}

function ensureBroadcastListeners(): void {
  if (unsubTokenRefreshListener || unsubLogoutListener) return;
  if (typeof authBroadcast?.onTokenRefreshed === "function") {
    unsubTokenRefreshListener = authBroadcast.onTokenRefreshed((token, sessionPolicy, scope) => {
      if (token) {
        lastBroadcastToken = { accessToken: token, receivedAt: Date.now(), scope, sessionPolicy };
        lastCoordinatedRefreshToken = token;
        lastOutcome = { kind: "ok", timestamp: Date.now() };
        notifyPendingWakeups();
      }
    });
  }
  if (typeof authBroadcast?.onLogout === "function") {
    unsubLogoutListener = authBroadcast.onLogout(() => {
      sessionGeneration += 1;
      lastBroadcastLogoutAt = Date.now();
      lastBroadcastToken = null;
      lastCoordinatedRefreshToken = null;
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

function createSessionSupersededError(): Error & {
  status: number;
  code: string;
  isSupersededAuthFlight: boolean;
} {
  const err = new Error("Session refresh superseded by logout or new authentication") as Error & {
    status: number;
    code: string;
    isSupersededAuthFlight: boolean;
  };
  err.status = 401;
  err.code = "SESSION_SUPERSEDED";
  err.isSupersededAuthFlight = true;
  return err;
}

/** Returns true when an error represents an obsolete pre-reset or pre-login refresh flight. */
export function isSupersededAuthFlightError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === "object" &&
    (error as { isSupersededAuthFlight?: unknown }).isSupersededAuthFlight === true,
  );
}

/** Returns the monotonically increasing generation counter for the active tab auth session. */
export function getSessionAuthGeneration(): number {
  return sessionGeneration;
}

/** Returns the most recent access token obtained specifically via refresh coordination. */
export function getLastCoordinatedRefreshToken(): string | null {
  return lastCoordinatedRefreshToken;
}

function tryAdoptCrossTabToken(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
  expectedScope?: AuthBroadcastScope,
): { accessToken: string; sessionPolicy?: AuthSessionPolicySnapshot } | null {
  if (lastBroadcastLogoutAt >= waitStartedAt) return null;
  if (
    lastBroadcastToken &&
    lastBroadcastToken.receivedAt >= waitStartedAt &&
    lastBroadcastToken.accessToken &&
    lastBroadcastToken.accessToken !== tokenBeforeWait &&
    areScopesCompatible(lastBroadcastToken.scope, expectedScope)
  ) {
    return {
      accessToken: lastBroadcastToken.accessToken,
      ...(lastBroadcastToken.sessionPolicy
        ? { sessionPolicy: lastBroadcastToken.sessionPolicy }
        : {}),
    };
  }
  const activeToken = secureTokenService.getAccessToken();
  if (
    activeToken &&
    activeToken !== tokenBeforeWait &&
    activeToken === lastCoordinatedRefreshToken
  ) {
    return { accessToken: activeToken };
  }
  return null;
}

async function waitForPendingCrossTabBroadcast(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
  graceMs: number,
  capturedGeneration: number,
  expectedScope?: AuthBroadcastScope,
): Promise<
  | { status: "adopted"; accessToken: string; sessionPolicy?: AuthSessionPolicySnapshot }
  | { status: "logout" }
  | { status: "superseded" }
  | { status: "timeout" }
> {
  if (lastBroadcastLogoutAt >= waitStartedAt) return { status: "logout" };
  if (sessionGeneration !== capturedGeneration) return { status: "superseded" };
  const immediate = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt, expectedScope);
  if (immediate) return { status: "adopted", ...immediate };
  if (graceMs <= 0) return { status: "timeout" };

  return new Promise((resolve) => {
    let settled = false;
    const finish = (
      outcome:
        | { status: "adopted"; accessToken: string; sessionPolicy?: AuthSessionPolicySnapshot }
        | { status: "logout" }
        | { status: "superseded" }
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
      if (sessionGeneration !== capturedGeneration) {
        finish({ status: "superseded" });
        return;
      }
      const adopted = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt, expectedScope);
      if (adopted) finish({ status: "adopted", ...adopted });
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
  if (inFlightPromise && inFlightGeneration === sessionGeneration) {
    appLogger.auth("[SessionRefreshCoordinator] Joining existing in-tab refresh flight");
    return inFlightPromise as Promise<CoordinatedRefreshResult<TResult>>;
  }

  const capturedGeneration = sessionGeneration;
  const lockName = deps.lockName ?? REFRESH_LOCK_NAME;
  const leaseTtlMs = deps.leaseTtlMs ?? DEFAULT_LEASE_TTL_MS;
  const graceMs = deps.broadcastGraceMs ?? CROSS_TAB_BROADCAST_GRACE_MS;
  const tokenBeforeWait = secureTokenService.getAccessToken();
  const waitStartedAt = Date.now();

  const assertActiveGeneration = (): void => {
    if (lastBroadcastLogoutAt >= waitStartedAt) throw createSessionRevokedError();
    if (sessionGeneration !== capturedGeneration) throw createSessionSupersededError();
  };

  const flight = acquireExclusiveRefreshLock<CoordinatedRefreshResult<TResult>>(
    lockName,
    tabInstanceId,
    leaseTtlMs,
    async () => {
      assertActiveGeneration();

      const adopted = tryAdoptCrossTabToken(tokenBeforeWait, waitStartedAt, deps.scope);
      if (adopted) {
        appLogger.auth("[SessionRefreshCoordinator] Adopted fresh cross-tab token inside lock");
        lastOutcome = { kind: "ok", timestamp: Date.now() };
        return { source: "adopted_cross_tab", ...adopted };
      }

      if (hasRecentSiblingEpoch(waitStartedAt, tabInstanceId)) {
        const waited = await waitForPendingCrossTabBroadcast(
          tokenBeforeWait,
          waitStartedAt,
          graceMs,
          capturedGeneration,
          deps.scope,
        );
        if (waited.status === "logout") throw createSessionRevokedError();
        if (waited.status === "superseded") throw createSessionSupersededError();
        if (waited.status === "adopted") {
          appLogger.auth(
            "[SessionRefreshCoordinator] Adopted delayed cross-tab broadcast via epoch guard",
          );
          lastOutcome = { kind: "ok", timestamp: Date.now() };
          return {
            source: "adopted_cross_tab",
            accessToken: waited.accessToken,
            ...(waited.sessionPolicy ? { sessionPolicy: waited.sessionPolicy } : {}),
          };
        }
      }

      assertActiveGeneration();
      const executed = await deps.executeRefresh();
      // Abort commit and cross-tab broadcast if logout or a new login superseded this flight.
      assertActiveGeneration();

      const completedAt = Date.now();
      secureTokenService.setAccessToken(executed.accessToken);
      lastCoordinatedRefreshToken = executed.accessToken;
      lastBroadcastToken = {
        accessToken: executed.accessToken,
        receivedAt: completedAt,
        scope: deps.scope,
        sessionPolicy: executed.sessionPolicy,
      };
      lastOutcome = { kind: "ok", timestamp: completedAt };
      writeRefreshEpoch(completedAt, tabInstanceId);
      authBroadcast?.broadcastTokenRefreshed?.(
        executed.accessToken,
        undefined,
        deps.scope,
        executed.sessionPolicy,
      );
      return { source: "network", accessToken: executed.accessToken, value: executed.value };
    },
  );

  inFlightPromise = flight as Promise<CoordinatedRefreshResult<unknown>>;
  inFlightGeneration = capturedGeneration;
  try {
    return await flight;
  } finally {
    if (inFlightPromise === flight) {
      inFlightPromise = null;
      inFlightGeneration = null;
    }
  }
}

/** Marks a new authenticated session/login and supersedes any older in-flight refresh work. */
export function recordRefreshSuccess(): void {
  sessionGeneration += 1;
  inFlightPromise = null;
  inFlightGeneration = null;
  lastBroadcastToken = null;
  lastCoordinatedRefreshToken = null;
  lastOutcome = { kind: "ok", timestamp: Date.now() };
  notifyPendingWakeups();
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

/** Resets coordinator state and tab-owned storage markers while superseding active flights. */
export function resetSessionRefreshCoordinator(): void {
  sessionGeneration += 1;
  inFlightPromise = null;
  inFlightGeneration = null;
  lastOutcome = null;
  lastBroadcastToken = null;
  lastCoordinatedRefreshToken = null;
  lastBroadcastLogoutAt = 0;
  notifyPendingWakeups();
  pendingWakeups.clear();
  unsubTokenRefreshListener?.();
  unsubTokenRefreshListener = null;
  unsubLogoutListener?.();
  unsubLogoutListener = null;
  clearRefreshLockAndEpochStorage(tabInstanceId);
}
