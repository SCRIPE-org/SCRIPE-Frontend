/**
 * Cross-Tab Authentication Broadcast
 *
 * Uses BroadcastChannel API to sync auth events across same-origin browser tabs
 * with origin/tenant/principal scoping so foreign origins, tenants, or differing
 * principals in another tab never silently corrupt the active tab's state.
 */

import { isPrincipalType } from "./principal-type";
import { secureTokenService } from "./secure-token-service";
import {
  runSessionCleanupCallbacks,
  sweepScopedSessionStorageOnLogout,
} from "./session-cleanup-registry";
import { appLogger } from "./logger";
import { BRAND } from "@core/config/branding";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import {
  formatActivePrincipalKey,
  getActivePrincipalKey,
  parseActivePrincipalKey,
  readPersistedAppPrincipalKey,
  removeSignedOutAppRecord,
} from "./active-principal";
import { commitSessionPolicyToRestoredStore } from "@core/auth/auth-failure-classifier";

const TENANT_BREADCRUMBS_KEY = "scr_tenant_breadcrumbs";
const SESSION_INSTANCE_KEY = "scr_auth_session_instance";
const SESSION_INSTANCE_SEQ_KEY = "scr_auth_session_seq";
const MAX_SUPERSEDED_INSTANCE_IDS = 32;

function parseSessionInstanceSeq(id?: string | null): number | null {
  if (!id) return null;
  const dotIndex = id.indexOf(".");
  if (dotIndex <= 0) return null;
  const seq = Number(id.slice(0, dotIndex));
  return Number.isInteger(seq) && seq > 0 ? seq : null;
}

function compareSessionInstanceIds(a: string, b: string): number | null {
  const seqA = parseSessionInstanceSeq(a);
  const seqB = parseSessionInstanceSeq(b);
  if (seqA === null || seqB === null) return null;
  if (seqA !== seqB) return seqA - seqB;
  return a < b ? -1 : a > b ? 1 : 0;
}

export interface AuthBroadcastScope {
  origin?: string;
  tenantId?: string | null;
  tenantCode?: string | null;
  principalId?: string | null;
  principalUsername?: string | null;
  principalType?: string | null;
  sessionInstanceId?: string | null;
  logoutScope?: "app" | "central";
}

/** Non-secret session policy metadata synchronized across same-origin refresh broadcasts. */
export interface AuthSessionPolicySnapshot {
  mustChangePassword?: boolean;
  requireMfaEnrollment?: boolean;
  subscriptionStatus?: string | null;
  gracePhase?: string | null;
  editionName?: string | null;
  defaultRedirectPath?: string | null;
}

export type AuthBroadcastEvent =
  | { type: "LOGOUT"; scope?: AuthBroadcastScope }
  | { type: "LOGIN_SUCCESS"; scope?: AuthBroadcastScope }
  | {
      type: "TOKEN_REFRESHED";
      accessToken: string;
      expiresAt?: number;
      scope?: AuthBroadcastScope;
      sessionPolicy?: AuthSessionPolicySnapshot;
    }
  | { type: "IMPERSONATION_START"; scope?: AuthBroadcastScope }
  | { type: "IMPERSONATION_STOP"; scope?: AuthBroadcastScope };

class AuthBroadcastService {
  private channel: BroadcastChannel | null = null;

  private onLogoutCallbacks = new Set<() => void>();
  private onLoginSuccessCallbacks = new Set<(scope?: AuthBroadcastScope) => void>();
  private onTokenRefreshedCallbacks = new Set<
    (
      token: string,
      sessionPolicy?: AuthSessionPolicySnapshot,
      scope?: AuthBroadcastScope,
      meta?: { policyCommitFailed?: boolean },
    ) => void
  >();
  private onImpersonationCallbacks = new Set<(type: "start" | "stop") => void>();
  private onSessionInstanceReconciledCallbacks = new Set<
    (nextId: string, prevId: string | null) => void
  >();
  private activeSessionInstanceId: string | null = null;
  private lastAllocatedSeq = 0;
  private supersededSessionInstanceIds = new Set<string>();

  constructor() {
    if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(BRAND.authChannel);
        this.channel.onmessage = (event: MessageEvent<AuthBroadcastEvent>) => {
          this.handleMessage(event.data);
        };
        appLogger.debug("[AuthBroadcast] Channel initialized");
      } catch {
        appLogger.warn("[AuthBroadcast] BroadcastChannel not available");
      }
    }
  }

  private clearSiblingSessionForImpersonation(): void {
    secureTokenService.clearTokens();
    useAppStore.getState().logout();
    runSessionCleanupCallbacks();
    if (typeof window !== "undefined") {
      try {
        sweepScopedSessionStorageOnLogout();
        removeSignedOutAppRecord();
        sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
        sessionStorage.removeItem(TENANT_BREADCRUMBS_KEY);
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
    }
  }

  private isMatchingOrigin(scope?: AuthBroadcastScope): boolean {
    if (!scope?.origin || typeof window === "undefined") return true;
    return scope.origin === window.location.origin;
  }

  private addSupersededSessionInstanceId(id: string | null): void {
    if (!id) return;
    this.supersededSessionInstanceIds.add(id);
    while (this.supersededSessionInstanceIds.size > MAX_SUPERSEDED_INSTANCE_IDS) {
      const oldest = this.supersededSessionInstanceIds.values().next().value;
      if (oldest === undefined) break;
      this.supersededSessionInstanceIds.delete(oldest);
    }
  }

  private getCurrentPrincipalKeyFromState(): string | null {
    const appState = useAppStore.getState();
    const tabKey = getActivePrincipalKey();
    if (tabKey) return tabKey;
    return appState.user?.id
      ? formatActivePrincipalKey({
          principalType: appState.principalType,
          tenantId: appState.user.tenantId ?? null,
          principalId: String(appState.user.id),
        })
      : null;
  }

  private isCompatibleTenantAndPrincipal(
    scope: AuthBroadcastScope | undefined,
    allowCentralOverride = false,
    options?: { ignoreSessionInstance?: boolean; token?: boolean },
  ): boolean {
    if (!this.isMatchingOrigin(scope)) return false;
    if (allowCentralOverride && scope?.logoutScope === "central") return true;
    const appState = useAppStore.getState();
    const effectiveKey = this.getCurrentPrincipalKeyFromState();
    const parsedKey = parseActivePrincipalKey(effectiveKey);
    const currentType = parsedKey?.principalType ?? appState.principalType;
    if (options?.token) {
      // Only an unbound bootstrap can accept an unbound refresh.
      if (appState.user?.id && !isPrincipalType(appState.principalType)) return false;
      if (parsedKey && appState.principalType !== parsedKey.principalType) return false;
      if (scope?.principalId && !isPrincipalType(scope.principalType)) return false;
      if ((scope?.principalType ?? null) !== (currentType ?? null)) return false;
    }
    if (!scope) return true;
    const currentTenantId = parsedKey?.tenantId ?? null;
    const currentPrincipalId = parsedKey?.principalId ?? null;
    if (scope.principalType && currentType && scope.principalType !== currentType) return false;
    const currentTenantCode = appState.tenantCode?.toUpperCase() ?? null;

    if (scope.tenantId && currentTenantId && scope.tenantId !== currentTenantId) {
      return false;
    }

    if (
      scope.tenantCode &&
      currentTenantCode &&
      scope.tenantCode.toUpperCase() !== currentTenantCode
    ) {
      return false;
    }

    if (scope.principalUsername && appState.user?.username) {
      if (scope.principalUsername.toLowerCase() !== appState.user.username.toLowerCase()) {
        return false;
      }
    } else if (
      scope.principalId &&
      currentPrincipalId &&
      scope.principalId !== currentPrincipalId
    ) {
      return false;
    }

    if (!options?.ignoreSessionInstance && scope.sessionInstanceId) {
      if (this.supersededSessionInstanceIds.has(scope.sessionInstanceId)) {
        return false;
      }
      if (
        this.activeSessionInstanceId &&
        scope.sessionInstanceId !== this.activeSessionInstanceId
      ) {
        const cmp = compareSessionInstanceIds(
          scope.sessionInstanceId,
          this.activeSessionInstanceId,
        );
        if (cmp !== null) {
          // Reject lower total-order instances (including equal-seq tie-breaks) while accepting newer logins.
          if (cmp < 0) {
            return false;
          }
        } else {
          return false;
        }
      }
    }

    return true;
  }

  private resolveOutgoingScope(scope?: AuthBroadcastScope): AuthBroadcastScope | undefined {
    const currentOrigin = typeof window !== "undefined" ? window.location.origin : undefined;
    const sessionInstanceId = scope?.sessionInstanceId ?? this.activeSessionInstanceId ?? undefined;
    if (!scope && !currentOrigin && !sessionInstanceId) return undefined;
    return {
      origin: currentOrigin,
      ...(sessionInstanceId ? { sessionInstanceId } : {}),
      ...scope,
    };
  }

  private handleMessage(event: AuthBroadcastEvent): void {
    if (!event || typeof event !== "object") return;

    switch (event.type) {
      case "LOGOUT":
        if (!this.isCompatibleTenantAndPrincipal(event.scope, true)) {
          appLogger.debug("[AuthBroadcast] Ignored foreign-origin/foreign-tenant LOGOUT");
          return;
        }
        appLogger.debug("[AuthBroadcast] Received LOGOUT from another tab");
        useAppStore.getState().logout();
        if (typeof window !== "undefined") {
          try {
            removeSignedOutAppRecord();
            sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
            sessionStorage.removeItem(TENANT_BREADCRUMBS_KEY);
          } catch {
            // Ignore storage errors in restricted browsing contexts
          }
        }
        for (const cb of this.onLogoutCallbacks) {
          cb();
        }
        break;

      case "LOGIN_SUCCESS":
        if (!this.isMatchingOrigin(event.scope)) {
          appLogger.debug("[AuthBroadcast] Ignored foreign-origin LOGIN_SUCCESS");
          return;
        }
        appLogger.debug("[AuthBroadcast] Received LOGIN_SUCCESS from another tab");
        if (
          event.scope?.sessionInstanceId &&
          this.isCompatibleTenantAndPrincipal(event.scope, false, { ignoreSessionInstance: true })
        ) {
          this.reconcileSessionInstanceId(event.scope.sessionInstanceId, {
            invalidateActiveFlights: true,
          });
        }
        for (const cb of this.onLoginSuccessCallbacks) {
          cb(event.scope);
        }
        break;

      case "TOKEN_REFRESHED":
        if (!this.isCompatibleTenantAndPrincipal(event.scope, false, { token: true })) {
          appLogger.debug("[AuthBroadcast] Ignored foreign-origin/foreign-tenant TOKEN_REFRESHED");
          return;
        }
        appLogger.debug("[AuthBroadcast] Received TOKEN_REFRESHED from another tab");
        if (
          event.scope?.sessionInstanceId &&
          event.scope.sessionInstanceId !== this.activeSessionInstanceId
        ) {
          this.reconcileSessionInstanceId(event.scope.sessionInstanceId, {
            invalidateActiveFlights: Boolean(this.activeSessionInstanceId),
          });
        }
        secureTokenService.setAccessToken(event.accessToken);
        if (event.expiresAt) {
          secureTokenService.setTokenExpiry(event.expiresAt);
        }
        let policyCommitFailed = false;
        if (event.sessionPolicy) {
          const policyResult = commitSessionPolicyToRestoredStore(
            () => useAppStore.getState(),
            event.sessionPolicy,
          );
          if (policyResult.storagePersistenceError) {
            appLogger.warn(
              "[AuthBroadcast] Failed to persist sibling session policy to storage; keeping in-memory session active",
              policyResult.storagePersistenceError,
            );
          }
          if (!policyResult.skippedUnauthenticated && !policyResult.memoryCommitted) {
            policyCommitFailed = true;
          }
        }
        for (const cb of this.onTokenRefreshedCallbacks) {
          cb(
            event.accessToken,
            policyCommitFailed ? undefined : event.sessionPolicy,
            event.scope,
            policyCommitFailed ? { policyCommitFailed: true } : undefined,
          );
        }
        break;

      case "IMPERSONATION_START":
        if (!this.isMatchingOrigin(event.scope)) return;
        appLogger.debug("[AuthBroadcast] Received IMPERSONATION_START from another tab");
        this.clearSiblingSessionForImpersonation();
        if (typeof window !== "undefined") {
          sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
        }
        for (const cb of this.onImpersonationCallbacks) {
          cb("start");
        }
        break;

      case "IMPERSONATION_STOP":
        if (!this.isMatchingOrigin(event.scope)) return;
        appLogger.debug("[AuthBroadcast] Received IMPERSONATION_STOP from another tab");
        this.clearSiblingSessionForImpersonation();
        if (typeof window !== "undefined") {
          sessionStorage.removeItem(STORAGE_KEYS.IMPERSONATING);
          sessionStorage.removeItem(STORAGE_KEYS.user_backup_token);
        }
        for (const cb of this.onImpersonationCallbacks) {
          cb("stop");
        }
        break;
    }
  }

  // ─── Register Callbacks ───────────────────────────────────────

  onLogout(callback: () => void): () => void {
    this.onLogoutCallbacks.add(callback);
    return () => {
      this.onLogoutCallbacks.delete(callback);
    };
  }

  onLoginSuccess(callback: (scope?: AuthBroadcastScope) => void): () => void {
    this.onLoginSuccessCallbacks.add(callback);
    return () => {
      this.onLoginSuccessCallbacks.delete(callback);
    };
  }

  onTokenRefreshed(
    callback: (
      token: string,
      sessionPolicy?: AuthSessionPolicySnapshot,
      scope?: AuthBroadcastScope,
      meta?: { policyCommitFailed?: boolean },
    ) => void,
  ): () => void {
    this.onTokenRefreshedCallbacks.add(callback);
    return () => {
      this.onTokenRefreshedCallbacks.delete(callback);
    };
  }

  onImpersonation(callback: (type: "start" | "stop") => void): () => void {
    this.onImpersonationCallbacks.add(callback);
    return () => {
      this.onImpersonationCallbacks.delete(callback);
    };
  }

  onSessionInstanceReconciled(
    callback: (nextId: string, prevId: string | null) => void,
  ): () => void {
    this.onSessionInstanceReconciledCallbacks.add(callback);
    return () => {
      this.onSessionInstanceReconciledCallbacks.delete(callback);
    };
  }

  getSessionInstanceId(): string | null {
    return this.activeSessionInstanceId;
  }

  readOriginSessionInstanceId(): string | null {
    if (typeof window === "undefined") return null;
    try {
      const value = window.localStorage.getItem(SESSION_INSTANCE_KEY);
      return value && value.trim() ? value.trim() : null;
    } catch {
      return null;
    }
  }

  setSessionInstanceId(id: string | null): void {
    const previousId = this.activeSessionInstanceId;
    this.activeSessionInstanceId = id;
    if (id === null) {
      this.supersededSessionInstanceIds.clear();
      if (typeof window !== "undefined" && previousId) {
        try {
          if (window.localStorage.getItem(SESSION_INSTANCE_KEY) === previousId) {
            window.localStorage.removeItem(SESSION_INSTANCE_KEY);
          }
        } catch {
          // Ignore storage errors in restricted browsing contexts
        }
      }
    }
  }

  reconcileSessionInstanceId(
    nextId: string | null | undefined,
    options?: { invalidateActiveFlights?: boolean },
  ): boolean {
    if (!nextId) return false;
    if (nextId === this.activeSessionInstanceId) return true;
    if (this.supersededSessionInstanceIds.has(nextId)) return false;
    const previousId = this.activeSessionInstanceId;
    if (previousId) {
      const cmp = compareSessionInstanceIds(nextId, previousId);
      if (cmp !== null && cmp < 0) {
        return false;
      }
    }
    const nextSeq = parseSessionInstanceSeq(nextId);
    this.addSupersededSessionInstanceId(previousId);
    this.activeSessionInstanceId = nextId;
    if (nextSeq !== null && nextSeq > this.lastAllocatedSeq) {
      this.lastAllocatedSeq = nextSeq;
    }
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SESSION_INSTANCE_KEY, nextId);
        if (nextSeq !== null) {
          const storedSeqRaw = Number(window.localStorage.getItem(SESSION_INSTANCE_SEQ_KEY));
          const storedSeq = Number.isInteger(storedSeqRaw) && storedSeqRaw > 0 ? storedSeqRaw : 0;
          if (nextSeq > storedSeq) {
            window.localStorage.setItem(SESSION_INSTANCE_SEQ_KEY, String(nextSeq));
          }
        }
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
    }
    if (options?.invalidateActiveFlights) {
      for (const cb of this.onSessionInstanceReconciledCallbacks) {
        cb(nextId, previousId);
      }
    }
    return true;
  }

  syncInstanceIdFromOriginIfCompatible(): void {
    // Only perform initial null -> originId hydration; never overwrite an existing tab session instance.
    if (this.activeSessionInstanceId !== null) return;
    const originInstanceId = this.readOriginSessionInstanceId();
    if (!originInstanceId) return;
    const currentPrincipal = this.getCurrentPrincipalKeyFromState();
    const persistedPrincipal = readPersistedAppPrincipalKey();
    if (currentPrincipal && persistedPrincipal && currentPrincipal === persistedPrincipal) {
      this.reconcileSessionInstanceId(originInstanceId, {
        invalidateActiveFlights: false,
      });
    }
  }

  rotateSessionInstanceId(): string {
    let storedSeq = 0;
    if (typeof window !== "undefined") {
      try {
        const parsed = Number(window.localStorage.getItem(SESSION_INSTANCE_SEQ_KEY));
        if (Number.isInteger(parsed) && parsed > 0) {
          storedSeq = parsed;
        }
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
    }
    const nextSeq = Math.max(storedSeq, this.lastAllocatedSeq) + 1;
    this.lastAllocatedSeq = nextSeq;
    const randomPart =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const nextId = `${nextSeq}.${randomPart}`;
    this.addSupersededSessionInstanceId(this.activeSessionInstanceId);
    this.activeSessionInstanceId = nextId;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(SESSION_INSTANCE_SEQ_KEY, String(nextSeq));
        window.localStorage.setItem(SESSION_INSTANCE_KEY, nextId);
      } catch {
        // Ignore storage errors in restricted browsing contexts
      }
    }
    return nextId;
  }

  // ─── Broadcast Events ────────────────────────────────────────

  broadcastLogout(scope?: AuthBroadcastScope): void {
    this.post({ type: "LOGOUT", scope: this.resolveOutgoingScope(scope) });
  }

  broadcastLoginSuccess(scope?: AuthBroadcastScope): void {
    const sessionInstanceId = scope?.sessionInstanceId ?? this.rotateSessionInstanceId();
    this.post({
      type: "LOGIN_SUCCESS",
      scope: this.resolveOutgoingScope({
        ...scope,
        sessionInstanceId,
      }),
    });
  }

  broadcastTokenRefreshed(
    accessToken: string,
    expiresAt?: number,
    scope?: AuthBroadcastScope,
    sessionPolicy?: AuthSessionPolicySnapshot,
  ): void {
    this.post({
      type: "TOKEN_REFRESHED",
      accessToken,
      expiresAt,
      scope: this.resolveOutgoingScope(scope),
      ...(sessionPolicy ? { sessionPolicy } : {}),
    });
  }

  broadcastImpersonationStart(): void {
    this.post({ type: "IMPERSONATION_START", scope: this.resolveOutgoingScope() });
  }

  broadcastImpersonationStop(): void {
    this.post({ type: "IMPERSONATION_STOP", scope: this.resolveOutgoingScope() });
  }

  private post(event: AuthBroadcastEvent): void {
    try {
      this.channel?.postMessage(event);
    } catch {
      // Ignore — channel may be closed
    }
  }

  /** Close the channel (e.g. on component unmount) */
  close(): void {
    this.channel?.close();
    this.channel = null;
  }
}

/** Singleton instance — safe to import anywhere */
export const authBroadcast = new AuthBroadcastService();
