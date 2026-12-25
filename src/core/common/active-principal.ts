"use client";

import { STORAGE_KEYS } from "@core/config/storage-keys";

export type ActivePrincipalType = "user" | "customer_account";

export interface PrincipalIdentityDescriptor {
  principalType?: ActivePrincipalType | string | null;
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
  const principalType = descriptor.principalType ?? "user";
  if (principalType !== "user" && principalType !== "customer_account") return null;
  const tenantSegment = descriptor.tenantId?.trim() || "platform";
  return `${ACTIVE_PRINCIPAL_KEY_PREFIX}${principalType}:${tenantSegment}:${principalId}`;
}

/**
 * Parses a versioned `v2:{principalType}:{tenantId}:{principalId}` key, rejecting unversioned
 * legacy (`user:*`, `admin:*`, `customer_account:*`) and legacy `v2:admin:*` entries.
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
  if (principalType !== "user" && principalType !== "customer_account") return null;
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

/**
 * Reads persisted `app-storage` v2 principal key (`v2:{principalType}:{tenantId}:{principalId}`)
 * for cross-tab overwrite detection. Rejects unversioned / v1 auth state.
 */
export function readPersistedAppPrincipalKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.APP_STORE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      version?: number;
      state?: {
        principalType?: string;
        isAuthenticated?: boolean;
        user?: { id?: unknown; tenantId?: unknown } | null;
      };
    };
    if (parsed?.version !== 2) return null;
    const st = parsed?.state;
    if (!st?.isAuthenticated || !st.user?.id) return null;
    return formatActivePrincipalKey({
      principalType: st.principalType,
      tenantId: typeof st.user.tenantId === "string" ? st.user.tenantId : null,
      principalId: String(st.user.id),
    });
  } catch {
    return null;
  }
}

function isPersistedAppStoreClearedOrLoggedOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.APP_STORE);
    if (raw === null) return true;
    const parsed = JSON.parse(raw) as {
      state?: { isAuthenticated?: boolean; user?: { id?: unknown } | null };
    };
    const st = parsed?.state;
    return st?.isAuthenticated === false || !st?.user?.id;
  } catch {
    return false;
  }
}

/**
 * Evaluates whether another tab on the same origin switched/cleared the persisted principal
 * behind this tab's back (`tabKey !== incoming/persisted/storeKey`).
 */
export function detectPrincipalDivergence(params: {
  storePrincipalType?: string | null;
  storeUser?: { id?: unknown; tenantId?: unknown } | null;
  incoming?: PrincipalIdentityDescriptor | null;
}): { diverged: boolean; persistedKey: string | null } {
  const tabKey = getActivePrincipalKey();
  if (!tabKey) {
    return { diverged: false, persistedKey: null };
  }

  const incomingKey = params.incoming?.principalId
    ? formatActivePrincipalKey(params.incoming)
    : null;
  const persistedKey = readPersistedAppPrincipalKey();
  const storeKey = params.storeUser?.id
    ? formatActivePrincipalKey({
        principalType: params.storePrincipalType,
        tenantId: typeof params.storeUser.tenantId === "string" ? params.storeUser.tenantId : null,
        principalId: String(params.storeUser.id),
      })
    : null;

  const mismatchWithIncoming = Boolean(incomingKey && incomingKey !== tabKey);
  const mismatchWithPersisted = Boolean(persistedKey && persistedKey !== tabKey);
  const mismatchWithStore = Boolean(storeKey && storeKey !== tabKey);
  const clearedExternally = Boolean(
    persistedKey === null && storeKey !== null && isPersistedAppStoreClearedOrLoggedOut(),
  );

  return {
    diverged:
      mismatchWithIncoming || mismatchWithPersisted || mismatchWithStore || clearedExternally,
    persistedKey,
  };
}
