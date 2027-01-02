"use client";

import type { SessionProfile } from "@core/common/types/session-profile.types";
import { STORAGE_KEYS } from "@core/config/storage-keys";

import { isPrincipalType, type PrincipalType } from "./principal-type";

export type ActivePrincipalType = PrincipalType;

export interface PrincipalIdentityDescriptor {
  principalType?: string | null;
  tenantId?: string | null;
  principalId?: string | null;
}

const ACTIVE_PRINCIPAL_STORAGE_KEY = "scr_active_principal_key";
const ACTIVE_PRINCIPAL_KEY_PREFIX = "v2:";

/**
 * Formats a deterministic versioned per-tab principal identity key
 * (`v2:{principalType}:{tenantId}:{principalId}`).
 */
export function formatActivePrincipalKey(descriptor: PrincipalIdentityDescriptor): string | null {
  const principalId = descriptor.principalId?.trim();
  if (!principalId) return null;
  const { principalType } = descriptor;
  if (!isPrincipalType(principalType)) return null;
  const tenantSegment = descriptor.tenantId?.trim() || "platform";
  return `${ACTIVE_PRINCIPAL_KEY_PREFIX}${principalType}:${tenantSegment}:${principalId}`;
}

/**
 * Parses a versioned `v2:{principalType}:{tenantId}:{principalId}` key, rejecting unversioned
 * keys and principal kinds outside the two supported account families.
 */
export function parseActivePrincipalKey(key: string | null | undefined): {
  principalType: ActivePrincipalType;
  tenantId: string | null;
  principalId: string;
} | null {
  if (!key || !key.startsWith(ACTIVE_PRINCIPAL_KEY_PREFIX)) return null;
  const rest = key.slice(ACTIVE_PRINCIPAL_KEY_PREFIX.length);
  const firstSep = rest.indexOf(":");
  const secondSep = firstSep >= 0 ? rest.indexOf(":", firstSep + 1) : -1;
  if (firstSep <= 0 || secondSep <= firstSep + 1 || secondSep >= rest.length - 1) return null;
  const principalType = rest.slice(0, firstSep);
  if (!isPrincipalType(principalType)) return null;
  const tenantSegment = rest.slice(firstSep + 1, secondSep);
  const principalId = rest.slice(secondSep + 1);
  return {
    principalType,
    tenantId: tenantSegment === "platform" ? null : tenantSegment,
    principalId,
  };
}

/**
 * Reads the tab-scoped active principal key from `sessionStorage` (survives reloads within the
 * same tab, never shared across tabs on the same origin). Rejects unversioned/legacy keys.
 */
export function getActivePrincipalKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const key = window.sessionStorage.getItem(ACTIVE_PRINCIPAL_STORAGE_KEY);
    return parseActivePrincipalKey(key) ? key : null;
  } catch {
    return null;
  }
}

/**
 * Writes or clears the current tab's active principal key in `sessionStorage`.
 */
export function setActivePrincipalKey(key: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (key) {
      window.sessionStorage.setItem(ACTIVE_PRINCIPAL_STORAGE_KEY, key);
    } else {
      window.sessionStorage.removeItem(ACTIVE_PRINCIPAL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

/**
 * Convenience helper to derive and persist the active principal key from user/session fields.
 */
export function syncActivePrincipalKey(descriptor: PrincipalIdentityDescriptor): string | null {
  const key = formatActivePrincipalKey(descriptor);
  if (key) {
    setActivePrincipalKey(key);
  }
  return key;
}

/**
 * Clears the tab's recorded active principal identity on logout.
 */
export function clearActivePrincipalKey(): void {
  setActivePrincipalKey(null);
}

/** The store and cross-tab checks must agree on which versioned login hints are usable. */
export const APP_STORAGE_VERSION = 2;

export function persistedPrincipalKey(state: unknown): string | null {
  const hint = state as {
    principalType?: unknown;
    isAuthenticated?: unknown;
    user?: Partial<SessionProfile> | null;
  } | null;
  if (hint?.isAuthenticated !== true) return null;
  const { principalType, user } = hint;
  if (!isPrincipalType(principalType)) return null;
  if (typeof user?.id !== "string" || !user.id.trim()) return null;
  if (user.tenantId != null && (typeof user.tenantId !== "string" || !user.tenantId.trim())) {
    return null;
  }
  if (user.principalType !== undefined && user.principalType !== principalType) return null;
  if (
    user.isOperationalUser !== undefined &&
    user.isOperationalUser !== (principalType === "user")
  ) {
    return null;
  }
  if (
    principalType === "customer_account" &&
    (!user.tenantId ||
      user.role ||
      (user.restrictedFields != null && Object.keys(user.restrictedFields).length > 0) ||
      user.isSuperUser ||
      user.isTenantSuperUser ||
      (user.permissions != null &&
        (!Array.isArray(user.permissions) || user.permissions.length > 0)) ||
      (user.roles != null && (!Array.isArray(user.roles) || user.roles.length > 0)))
  ) {
    return null;
  }
  return formatActivePrincipalKey({ principalType, tenantId: user.tenantId, principalId: user.id });
}

// A rejected workspace requires verification in this tab, not a logout in every tab.
// A pending hint may confirm the existing login only. It never supplies a user or rights.
function pendingWorkspaceHint(state: unknown) {
  const hint = state as Partial<Record<string, unknown>> | null;
  if (hint?.isAuthenticated !== true || hint.user !== null) return null;
  if (!isPrincipalType(hint.principalType)) return null;
  if (
    !Array.isArray(hint.permissions) ||
    hint.permissions.length ||
    !Array.isArray(hint.roles) ||
    hint.roles.length ||
    !hint.restrictedFields ||
    typeof hint.restrictedFields !== "object" ||
    Array.isArray(hint.restrictedFields) ||
    Object.keys(hint.restrictedFields).length
  )
    return null;
  const marker = hint.pendingWorkspaceKey;
  if (
    marker !== null &&
    (typeof marker !== "string" ||
      parseActivePrincipalKey(marker)?.principalType !== hint.principalType)
  )
    return null;
  return { key: marker, principalType: hint.principalType };
}

function pendingPrincipal(
  state: unknown,
  key = getActivePrincipalKey(),
): string | null | undefined {
  const hint = pendingWorkspaceHint(state);
  if (!hint) return null;
  if (!key || hint.principalType !== parseActivePrincipalKey(key)?.principalType) return null;
  // A tab without session storage cannot confirm a login or signal a logout.
  if (hint.key === null) return undefined;
  return hint.key === key ? key : null;
}

export function matchingPendingPrincipalKey(state: unknown): string | null {
  return pendingPrincipal(state) ?? null;
}

// Distinguish unavailable storage from a cleared or incompatible identity in a sibling tab.
function readStoredState(): unknown {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.APP_STORE);
    if (raw == null) return null;
    const parsed = JSON.parse(raw) as { version?: unknown; state?: unknown };
    if (parsed?.version !== APP_STORAGE_VERSION) return null;
    return parsed.state ?? null;
  } catch {
    return undefined;
  }
}

/** Logout already cleared memory. Never erase a login that replaced it in storage. */
export function removeSignedOutAppRecord(): void {
  if (typeof window === "undefined") return;
  try {
    const state = readStoredState();
    if (state === undefined || persistedPrincipalKey(state) || pendingWorkspaceHint(state)) return;
    window.localStorage.removeItem(STORAGE_KEYS.APP_STORE);
  } catch {
    // Tab cleanup must finish even if storage is unavailable.
  }
}

export interface StoredLoginOwner {
  key: string | null;
  verificationId?: string;
}

/** Compare the identity before a pending or signed-out write replaces shared state. */
export function ownsStoredLogin(owner: StoredLoginOwner): boolean {
  const state = readStoredState();
  if (state === undefined) return false;
  const pending = pendingWorkspaceHint(state);
  const key = persistedPrincipalKey(state) ?? pending?.key;
  if (!key) return !pending;
  if (owner.key !== key) return false;
  const revision = (state as { verificationId?: unknown }).verificationId;
  return typeof revision !== "string" || revision === owner.verificationId;
}

function readStoredPrincipal(comparisonKey?: string): string | null | undefined {
  const state = readStoredState();
  if (state === undefined) return undefined;
  return persistedPrincipalKey(state) ?? pendingPrincipal(state, comparisonKey);
}

const MAX_PENDING_TRANSITION_AGE_MS = 30_000;

function isFreshTransitionPrincipalId(principalId: string): boolean {
  if (!principalId.startsWith("transition-")) return false;
  const match = /^transition-(\d{13,})(?:-|$)/.exec(principalId);
  if (!match) return false;
  const createdAtMs = Number(match[1]);
  if (!Number.isFinite(createdAtMs)) return false;
  const ageMs = Date.now() - createdAtMs;
  return ageMs >= 0 && ageMs <= MAX_PENDING_TRANSITION_AGE_MS;
}

/** A login redirect or sibling tab cannot end another tab's in-flight verification or fresh transition. */
export function isSiblingWorkspaceRecoveryPending(): boolean {
  const pending = pendingWorkspaceHint(readStoredState());
  if (!pending) return false;
  const parsed = pending.key ? parseActivePrincipalKey(pending.key) : null;
  if (
    parsed?.principalId.startsWith("transition-") &&
    !isFreshTransitionPrincipalId(parsed.principalId)
  ) {
    return false;
  }
  const activeKey = getActivePrincipalKey();
  if (!activeKey) return true;
  return pending.key !== null && pending.key !== activeKey;
}

/** True when shared storage holds another tab's fresh in-flight impersonation/session transition marker. */
export function hasSiblingPendingTransition(): boolean {
  const pending = pendingWorkspaceHint(readStoredState());
  if (!pending?.key) return false;
  const parsed = parseActivePrincipalKey(pending.key);
  return Boolean(
    parsed &&
      isFreshTransitionPrincipalId(parsed.principalId) &&
      pending.key !== getActivePrincipalKey(),
  );
}

export function readPersistedAppPrincipalKey(): string | null {
  return readStoredPrincipal() ?? null;
}

/**
 * Evaluates whether another tab on the same origin switched/cleared the persisted principal
 * behind this tab's back (`tabKey !== incoming/persisted/storeKey`).
 */
export function detectPrincipalDivergence(params: {
  storePrincipalType?: string | null;
  storeUser?: { id?: unknown; tenantId?: unknown } | null;
  incoming?: PrincipalIdentityDescriptor | null;
  storageChanged?: boolean;
}): { diverged: boolean; persistedKey: string | null } {
  const storeKey = params.storeUser?.id
    ? formatActivePrincipalKey({
        principalType: params.storePrincipalType,
        tenantId: typeof params.storeUser.tenantId === "string" ? params.storeUser.tenantId : null,
        principalId: String(params.storeUser.id),
      })
    : null;

  // A failed shared write can leave a verified session in memory without a
  // reload marker. Use it for comparison only, never to authorize hydration.
  const marker = getActivePrincipalKey();
  const tabKey = marker ?? storeKey;
  if (!tabKey) {
    // Keyless tabs cannot infer a logout from focus alone. An explicit sibling
    // storage change still cancels a pending verification after logout.
    if (
      params.storageChanged &&
      params.storeUser === null &&
      isPrincipalType(params.storePrincipalType)
    ) {
      const state = readStoredState();
      if (state !== undefined && !pendingWorkspaceHint(state) && !persistedPrincipalKey(state)) {
        return { diverged: true, persistedKey: null };
      }
    }
    return { diverged: false, persistedKey: null };
  }

  const incomingKey = params.incoming?.principalId
    ? formatActivePrincipalKey(params.incoming)
    : null;
  const stored = readStoredPrincipal(tabKey);
  const persistedKey = stored ?? null;
  const mismatchWithIncoming = Boolean(params.incoming?.principalId && incomingKey !== tabKey);
  const mismatchWithPersisted = Boolean(persistedKey && persistedKey !== tabKey);
  const mismatchWithStore = Boolean(params.storeUser?.id && storeKey !== tabKey);
  // During workspace verification the tab still owns its login, but has no user yet.
  // Without a marker, a missing record on focus can be our own failed write.
  // An explicit removal still signs the tab out. Unavailable storage is undefined.
  const pending = params.storeUser === null && isPrincipalType(params.storePrincipalType);
  const clearedExternally =
    stored === null &&
    ((marker !== null && storeKey !== null) ||
      (params.storageChanged === true && (pending || storeKey !== null)));

  return {
    diverged:
      mismatchWithIncoming || mismatchWithPersisted || mismatchWithStore || clearedExternally,
    persistedKey,
  };
}
