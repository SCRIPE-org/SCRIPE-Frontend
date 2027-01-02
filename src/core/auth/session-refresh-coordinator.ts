/**
 * Cross-Tab Single-Flight Session Refresh Coordinator (`UX-DEC-03` / `REC-011`)
 *
 * Ensures concurrent refresh triggers within a tab and across same-origin browser tabs
 * serialize onto one exclusive refresh flight via Web Locks / bounded storage lease
 * and adopt sibling-tab tokens over `BroadcastChannel`.
 */

import {
  formatActivePrincipalKey,
  getActivePrincipalKey,
  hasSiblingPendingTransition,
  readPersistedAppPrincipalKey,
} from "@core/common/active-principal";
import {
  authBroadcast,
  type AuthBroadcastScope,
  type AuthSessionPolicySnapshot,
} from "@core/common/broadcast-auth";
import { isPrincipalType } from "@core/common/principal-type";
import { appLogger } from "@core/common/logger";
import { secureTokenService } from "@core/common/secure-token-service";
import { registerSessionCleanupCallback } from "@core/common/session-cleanup-registry";
import type {
  AuthFailureClassification,
  AuthSessionFailureKind,
} from "./auth-failure-classifier";
import {
  acquireExclusiveRefreshLock,
  clearRefreshLockAndEpochStorage,
  hasRecentSiblingEpoch,
  writeRefreshEpoch,
} from "./refresh-lock-storage";

const REFRESH_LOCK_NAME = "scripe:auth:refresh";
const DEFAULT_LEASE_TTL_MS = 12_000;
const CROSS_TAB_BROADCAST_GRACE_MS = 250;
const JWT_SUB_CLAIMS = [
  "sub",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier",
  "nameid",
] as const;
const JWT_TID_CLAIMS = ["tenant_id", "tid", "tenantId"] as const;

function decodeJwtClaims(token: string | null | undefined): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json =
      typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function readJwtClaim(
  claims: Record<string, unknown> | null,
  keys: readonly string[],
): string | null {
  if (!claims) return null;
  for (const key of keys) {
    const val = claims[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return null;
}

const UUID_CLAIM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function claimsDiffer(
  jwtClaim: string | null,
  baseline: string | null | undefined,
  requireSameIdentifierSpace = false,
): boolean {
  if (!jwtClaim || !baseline) return false;
  const trimmedBaseline = baseline.trim();
  if (!trimmedBaseline) return false;
  const claimIsUuid = UUID_CLAIM_RE.test(jwtClaim);
  const baselineIsUuid = UUID_CLAIM_RE.test(trimmedBaseline);
  // Backend UserResponse ids are AES-GCM ciphertext while JWT claims carry raw GUIDs; skip cross-format comparison.
  if (requireSameIdentifierSpace && claimIsUuid !== baselineIsUuid) return false;
  return claimIsUuid && baselineIsUuid
    ? jwtClaim.toLowerCase() !== trimmedBaseline.toLowerCase()
    : jwtClaim !== trimmedBaseline;
}

/** Recorded outcome of the latest refresh attempt for downstream 401/DI guards. */
export interface SessionRefreshOutcomeSnapshot {
  readonly kind: "ok" | AuthSessionFailureKind;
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
  executeRefresh: (signal?: AbortSignal) => Promise<{
    accessToken: string;
    value: TResult;
    sessionPolicy?: AuthSessionPolicySnapshot;
  }>;
  scope?: AuthBroadcastScope;
  lockName?: string;
  leaseTtlMs?: number;
  broadcastGraceMs?: number;
  executionTimeoutMs?: number;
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

const sessionGenerationListeners = new Set<() => void>();
let sessionGeneration = 0;
let signInGeneration = 0;
let sessionLoginGeneration = 0;
let inFlight: {
  promise: Promise<CoordinatedRefreshResult<unknown>>;
  generation: number;
  scope?: AuthBroadcastScope;
} | null = null;
let lastOutcome: SessionRefreshOutcomeSnapshot | null = null;
let lastBroadcastToken: RecordedBroadcastToken | null = null;
let lastCoordinatedRefreshToken: string | null = null;
let lastCoordinatedRefreshScope: AuthBroadcastScope | undefined;
let pendingPolicyVerificationToken: string | null = null;
let recordedTokenSessionPolicy: {
  token: string;
  policy: AuthSessionPolicySnapshot;
} | null = null;
let preserveSiblingOnNextLoginMount = false;
let broadcastLogoutSeq = 0;
let unsubTokenRefreshListener: (() => void) | null = null;
let unsubLogoutListener: (() => void) | null = null;
let unsubImpersonationListener: (() => void) | null = null;
const pendingWakeups = new Set<() => void>();

function notifyPendingWakeups(): void {
  for (const wake of pendingWakeups) wake();
}

function areScopesCompatible(a?: AuthBroadcastScope, b?: AuthBroadcastScope): boolean {
  if ((a?.principalType ?? null) !== (b?.principalType ?? null)) return false;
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
  if (a.sessionInstanceId && b.sessionInstanceId && a.sessionInstanceId !== b.sessionInstanceId) {
    return false;
  }
  return true;
}

function ensureBroadcastListeners(): void {
  if (unsubTokenRefreshListener || unsubLogoutListener || unsubImpersonationListener) return;
  if (typeof authBroadcast?.onTokenRefreshed === "function") {
    unsubTokenRefreshListener = authBroadcast.onTokenRefreshed(
      (token, sessionPolicy, scope, meta) => {
        if (token) {
          if (meta?.policyCommitFailed) {
            recordedTokenSessionPolicy = null;
            pendingPolicyVerificationToken = token;
          } else if (sessionPolicy !== undefined) {
            pendingPolicyVerificationToken = null;
            recordedTokenSessionPolicy = { token, policy: { ...sessionPolicy } };
          } else {
            recordedTokenSessionPolicy = null;
            pendingPolicyVerificationToken = token;
          }
          lastBroadcastToken = {
            accessToken: token,
            receivedAt: Date.now(),
            scope,
            sessionPolicy: meta?.policyCommitFailed ? undefined : sessionPolicy,
          };
          lastCoordinatedRefreshToken = token;
          lastCoordinatedRefreshScope = scope;
          lastOutcome = { kind: "ok", timestamp: Date.now() };
          notifyPendingWakeups();
        }
      },
    );
  }
  if (typeof authBroadcast?.onLogout === "function") {
    unsubLogoutListener = authBroadcast.onLogout(() => {
      advanceSessionGeneration();
      broadcastLogoutSeq += 1;
      pendingPolicyVerificationToken = null;
      recordedTokenSessionPolicy = null;
      lastBroadcastToken = null;
      lastCoordinatedRefreshToken = null;
      lastCoordinatedRefreshScope = undefined;
      notifyPendingWakeups();
    });
  }
  if (typeof authBroadcast?.onImpersonation === "function") {
    unsubImpersonationListener = authBroadcast.onImpersonation(() => {
      advanceSessionGeneration();
      pendingPolicyVerificationToken = null;
      recordedTokenSessionPolicy = null;
      lastBroadcastToken = null;
      lastCoordinatedRefreshToken = null;
      lastCoordinatedRefreshScope = undefined;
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

export function createSessionSupersededError(): Error & {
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

/** A same-account sign-in in another tab can replace the session without updating app state. */
export function subscribeSessionAuthGeneration(listener: () => void): () => void {
  sessionGenerationListeners.add(listener);
  return () => {
    sessionGenerationListeners.delete(listener);
  };
}

function advanceSessionGeneration(): void {
  sessionGeneration += 1;
  signInGeneration += 1;
  for (const listener of sessionGenerationListeners) listener();
}

/** Returns the monotonically increasing generation counter for the active tab auth session. */
export function getSessionAuthGeneration(): number {
  return sessionGeneration;
}

/** Pending sign-ins also expire on store-only revocation, without interrupting a coordinated 401 retry. */
export function getSignInGeneration(): number {
  return signInGeneration;
}

/** Returns the most recent access token obtained specifically via refresh coordination. */
export function getLastCoordinatedRefreshToken(): string | null {
  return lastCoordinatedRefreshToken;
}

function tryAdoptCrossTabToken(
  tokenBeforeWait: string | null,
  waitStartedAt: number,
  capturedLogoutSeq: number,
  expectedScope?: AuthBroadcastScope,
): { accessToken: string; sessionPolicy?: AuthSessionPolicySnapshot } | null {
  if (broadcastLogoutSeq !== capturedLogoutSeq) return null;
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
    activeToken === lastCoordinatedRefreshToken &&
    areScopesCompatible(lastCoordinatedRefreshScope, expectedScope)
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
  capturedLoginGeneration: number,
  capturedLogoutSeq: number,
  expectedScope?: AuthBroadcastScope,
): Promise<
  | { status: "adopted"; accessToken: string; sessionPolicy?: AuthSessionPolicySnapshot }
  | { status: "logout" }
  | { status: "superseded" }
  | { status: "timeout" }
> {
  if (sessionLoginGeneration !== capturedLoginGeneration) return { status: "superseded" };
  if (broadcastLogoutSeq !== capturedLogoutSeq) return { status: "logout" };
  if (sessionGeneration !== capturedGeneration) return { status: "superseded" };
  const immediate = tryAdoptCrossTabToken(
    tokenBeforeWait,
    waitStartedAt,
    capturedLogoutSeq,
    expectedScope,
  );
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
      if (sessionLoginGeneration !== capturedLoginGeneration) {
        finish({ status: "superseded" });
        return;
      }
      if (broadcastLogoutSeq !== capturedLogoutSeq) {
        finish({ status: "logout" });
        return;
      }
      if (sessionGeneration !== capturedGeneration) {
        finish({ status: "superseded" });
        return;
      }
      const adopted = tryAdoptCrossTabToken(
        tokenBeforeWait,
        waitStartedAt,
        capturedLogoutSeq,
        expectedScope,
      );
      if (adopted) finish({ status: "adopted", ...adopted });
    };
    const timer = setTimeout(() => finish({ status: "timeout" }), graceMs);
    pendingWakeups.add(check);
    check();
  });
}

/**
 * Coordinates a refresh cycle across in-tab callers and same-origin tabs via
 * Web Locks / localStorage lease mutual exclusion and bounded broadcast grace so
 * concurrent tabs normally adopt a sibling rotation while preserving liveness if
 * a sibling tab stalls or drops its broadcast.
 */
export async function coordinateSessionRefresh<TResult>(
  deps: CoordinateRefreshDeps<TResult>,
): Promise<CoordinatedRefreshResult<TResult>> {
  ensureBroadcastListeners();
  const scope = deps.scope;
  if (
    (scope?.principalId || scope?.principalType != null) &&
    !isPrincipalType(scope.principalType)
  ) {
    throw createSessionSupersededError();
  }
  if (inFlight?.generation === sessionGeneration) {
    if (!areScopesCompatible(inFlight.scope, scope)) throw createSessionSupersededError();
    appLogger.auth("[SessionRefreshCoordinator] Joining existing in-tab refresh flight");
    return inFlight.promise as Promise<CoordinatedRefreshResult<TResult>>;
  }

  const capturedGeneration = sessionGeneration;
  const capturedLoginGeneration = sessionLoginGeneration;
  const capturedLogoutSeq = broadcastLogoutSeq;
  const lockName = deps.lockName ?? REFRESH_LOCK_NAME;
  const leaseTtlMs = deps.leaseTtlMs ?? DEFAULT_LEASE_TTL_MS;
  const graceMs = deps.broadcastGraceMs ?? CROSS_TAB_BROADCAST_GRACE_MS;
  const tokenBeforeWait = secureTokenService.getAccessToken();
  const waitStartedAt = Date.now();

  const assertActiveGeneration = (): void => {
    if (sessionLoginGeneration !== capturedLoginGeneration) throw createSessionSupersededError();
    if (broadcastLogoutSeq !== capturedLogoutSeq) throw createSessionRevokedError();
    if (sessionGeneration !== capturedGeneration) throw createSessionSupersededError();
    if (hasSiblingPendingTransition()) throw createSessionSupersededError();
    if (deps.scope?.sessionInstanceId) {
      const originInstanceNow = authBroadcast?.readOriginSessionInstanceId?.() ?? null;
      if (originInstanceNow && originInstanceNow !== deps.scope.sessionInstanceId) {
        throw createSessionSupersededError();
      }
    }
    const persistedPrincipalNow = readPersistedAppPrincipalKey();
    if (persistedPrincipalNow) {
      const tabPrincipalNow = getActivePrincipalKey();
      const expectedScopeKey = deps.scope?.principalId
        ? formatActivePrincipalKey({
            principalType: deps.scope.principalType,
            tenantId: deps.scope.tenantId ?? null,
            principalId: deps.scope.principalId,
          })
        : null;
      if (
        (tabPrincipalNow && persistedPrincipalNow !== tabPrincipalNow) ||
        (deps.scope?.principalId && persistedPrincipalNow !== expectedScopeKey)
      ) {
        throw createSessionSupersededError();
      }
    }
  };

  const execController = new AbortController();
  const flight = acquireExclusiveRefreshLock<CoordinatedRefreshResult<TResult>>(
    lockName,
    tabInstanceId,
    leaseTtlMs,
    async () => {
      assertActiveGeneration();

      const adopted = tryAdoptCrossTabToken(
        tokenBeforeWait,
        waitStartedAt,
        capturedLogoutSeq,
        deps.scope,
      );
      if (adopted) {
        assertActiveGeneration();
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
          capturedLoginGeneration,
          capturedLogoutSeq,
          deps.scope,
        );
        assertActiveGeneration();
        if (waited.status === "logout") throw createSessionRevokedError();
        if (waited.status === "superseded") throw createSessionSupersededError();
        if (waited.status === "adopted") {
          assertActiveGeneration();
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
      let executed: {
        accessToken: string;
        value: TResult;
        sessionPolicy?: AuthSessionPolicySnapshot;
      };
      try {
        executed = await deps.executeRefresh(execController.signal);
      } catch (error) {
        // Fence rejected flights too so obsolete 503/network errors never overwrite a newer login's ok state.
        assertActiveGeneration();
        throw error;
      }
      // Abort commit and cross-tab broadcast if logout, a new login, or execution deadline superseded this flight.
      assertActiveGeneration();
      if (execController.signal.aborted) {
        throw execController.signal.reason;
      }
      const nextClaims = decodeJwtClaims(executed.accessToken);
      const prevClaims = decodeJwtClaims(tokenBeforeWait);
      const nextSub = readJwtClaim(nextClaims, JWT_SUB_CLAIMS);
      const prevSub = readJwtClaim(prevClaims, JWT_SUB_CLAIMS);
      const nextTid = readJwtClaim(nextClaims, JWT_TID_CLAIMS);
      const prevTid = readJwtClaim(prevClaims, JWT_TID_CLAIMS);
      if (
        claimsDiffer(nextSub, prevSub) ||
        claimsDiffer(nextSub, deps.scope?.principalId, true) ||
        claimsDiffer(nextTid, prevTid) ||
        claimsDiffer(nextTid, deps.scope?.tenantId, true)
      ) {
        throw createSessionSupersededError();
      }

      const completedAt = Date.now();
      secureTokenService.setAccessToken(executed.accessToken);
      lastCoordinatedRefreshToken = executed.accessToken;
      lastCoordinatedRefreshScope = deps.scope;
      // Only sibling BroadcastChannel deliveries populate lastBroadcastToken so local clearTokens()
      // followed immediately in the same ms cannot re-adopt an invalidated local token.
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
    {
      executionTimeoutMs: deps.executionTimeoutMs,
      onExecutionTimeout: (timeoutErr) => execController.abort(timeoutErr),
    },
  );

  inFlight = { promise: flight, generation: capturedGeneration, scope };
  try {
    return await flight;
  } catch (error) {
    assertActiveGeneration();
    throw error;
  } finally {
    if (inFlight?.promise === flight) inFlight = null;
  }
}

/** Marks an adopted token whose session policy still awaits authoritative verification before route render. */
export function markAdoptedTokenPendingPolicyVerification(token: string): void {
  pendingPolicyVerificationToken = token;
}

/** Clears the adopted-token policy-verification gate once authoritative policy succeeds (preserving any newer active token's pending gate). */
export function clearAdoptedTokenPendingPolicyVerification(verifiedToken?: string): void {
  const activeNow =
    typeof secureTokenService.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : null;
  if (
    pendingPolicyVerificationToken &&
    activeNow &&
    pendingPolicyVerificationToken === activeNow &&
    (!verifiedToken || verifiedToken !== activeNow)
  ) {
    // A newer active token arrived before this verification completed; retain its pending gate.
    return;
  }
  if (
    !verifiedToken ||
    !pendingPolicyVerificationToken ||
    pendingPolicyVerificationToken === verifiedToken ||
    activeNow === verifiedToken
  ) {
    pendingPolicyVerificationToken = null;
  }
}

/** Returns true when an active token has not yet completed authoritative policy verification. */
export function hasPendingAdoptedPolicyVerification(activeToken?: string | null): boolean {
  if (!pendingPolicyVerificationToken) return false;
  return activeToken === undefined ? true : pendingPolicyVerificationToken === activeToken;
}

/** Caches authoritative session policy keyed by active token in memory (never touching localStorage). */
export function recordTokenSessionPolicy(
  token: string,
  policy: AuthSessionPolicySnapshot,
  options?: { merge?: boolean },
): void {
  if (!token) return;
  if (options?.merge && recordedTokenSessionPolicy?.token === token) {
    recordedTokenSessionPolicy = {
      token,
      policy: {
        ...recordedTokenSessionPolicy.policy,
        ...policy,
      },
    };
    return;
  }
  recordedTokenSessionPolicy = {
    token,
    policy: { ...policy },
  };
}

/** Reads the in-memory authoritative session policy recorded for `token`, if any. */
export function getRecordedTokenSessionPolicy(
  token?: string | null,
): AuthSessionPolicySnapshot | null {
  if (!token || !recordedTokenSessionPolicy || recordedTokenSessionPolicy.token !== token) {
    return null;
  }
  return { ...recordedTokenSessionPolicy.policy };
}

/** Clears cached in-memory policy snapshots (all or strictly for `token`). */
export function clearRecordedTokenSessionPolicy(token?: string): void {
  if (!token || recordedTokenSessionPolicy?.token === token) {
    recordedTokenSessionPolicy = null;
  }
}

/** Marks login-mount cleanup as releasing a superseded tab so sibling origin storage stays intact (including across React StrictMode double-mounts). */
export function markLoginMountPreserveSiblingSession(): void {
  preserveSiblingOnNextLoginMount = true;
}

/** Clears the preserve-sibling login-mount guard once a fresh login or route exit leaves the released auth view. */
export function clearLoginMountPreserveSiblingSession(): void {
  preserveSiblingOnNextLoginMount = false;
}

/** Returns true when login-mount cleanup must preserve sibling origin storage. */
export function isLoginMountPreservingSiblingSession(): boolean {
  return preserveSiblingOnNextLoginMount;
}

/** Marks a new authenticated session/login and supersedes any older in-flight refresh work. */
export function recordRefreshSuccess(): void {
  advanceSessionGeneration();
  sessionLoginGeneration += 1;
  inFlight = null;
  pendingPolicyVerificationToken = null;
  recordedTokenSessionPolicy = null;
  preserveSiblingOnNextLoginMount = false;
  lastBroadcastToken = null;
  lastCoordinatedRefreshToken = null;
  lastCoordinatedRefreshScope = undefined;
  lastOutcome = { kind: "ok", timestamp: Date.now() };
  notifyPendingWakeups();
}

/** Monotonic login-only epoch counter incremented strictly on replacement sign-ins, never on logout reset. */
export function getSessionLoginGeneration(): number {
  return sessionLoginGeneration;
}

/** Records a failed refresh disposition so downstream interceptors avoid transient logouts. */
export function recordRefreshFailure(
  classification: AuthFailureClassification,
  error: unknown,
): void {
  if (classification.kind === "terminal_revoked") {
    recordedTokenSessionPolicy = null;
    lastCoordinatedRefreshToken = null;
    lastCoordinatedRefreshScope = undefined;
    lastBroadcastToken = null;
  }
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
  advanceSessionGeneration();
  inFlight = null;
  lastOutcome = null;
  pendingPolicyVerificationToken = null;
  recordedTokenSessionPolicy = null;
  preserveSiblingOnNextLoginMount = false;
  lastBroadcastToken = null;
  lastCoordinatedRefreshToken = null;
  lastCoordinatedRefreshScope = undefined;
  notifyPendingWakeups();
  pendingWakeups.clear();
  unsubTokenRefreshListener?.();
  unsubTokenRefreshListener = null;
  unsubLogoutListener?.();
  unsubLogoutListener = null;
  unsubImpersonationListener?.();
  unsubImpersonationListener = null;
  clearRefreshLockAndEpochStorage(tabInstanceId);
}

if (typeof authBroadcast?.onSessionInstanceReconciled === "function") {
  // Keep login-instance reconciliation armed across resets so pre-coordinator API flights fence cleanly.
  authBroadcast.onSessionInstanceReconciled(() => {
    recordRefreshSuccess();
  });
}

if (typeof registerSessionCleanupCallback === "function") {
  // Clear cached adoption tokens on store/storage cleanup without bumping sessionGeneration mid-401 or unsubscribing logout listeners.
  registerSessionCleanupCallback(() => {
    signInGeneration += 1;
    pendingPolicyVerificationToken = null;
    recordedTokenSessionPolicy = null;
    lastBroadcastToken = null;
    lastCoordinatedRefreshToken = null;
    lastCoordinatedRefreshScope = undefined;
  });
}
