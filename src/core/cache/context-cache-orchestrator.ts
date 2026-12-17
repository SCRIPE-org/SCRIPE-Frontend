/**
 * 5-Plane Context Cache Isolation Orchestrator (`UX-DEC-04` / `F-SEC-006`)
 *
 * Bridges TanStack Query, `broadcastTenantContext`, `useAppStore` security claims,
 * impersonation transitions, and the core cleanup registry without introducing cycles
 * or modifying feature modules directly (`FE-001` / `FE-039`).
 */
import type { QueryClient } from "@tanstack/react-query";
import * as BroadcastAuthModule from "@core/common/broadcast-auth";
import { secureTokenService } from "@core/common/secure-token-service";
import {
  registerContextTransitionCleanupCallback,
  registerSessionCleanupCallback,
  runContextTransitionCleanupCallbacks,
  sweepScopedPreferenceStorage,
} from "@core/common/session-cleanup-registry";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import * as ApiFactoryModule from "@core/services/api-factory";
import { useAppStore } from "@core/store/useAppStore";
import { advanceContextCacheEpoch } from "./context-epoch-fence";
import { computePermissionFingerprint } from "./effective-scope-math";

/** Security boundary transition reasons that invalidate active query caches. */
export type ContextPurgeReason =
  | "logout"
  | "tenant-switch"
  | "actor-switch"
  | "org-switch"
  | "permission-change"
  | "impersonation";

export interface UnifiedContextPurgeOptions {
  /** Also invoke registered Zustand / preference storage cleanup callbacks (default `true`). */
  readonly clearStoresAndPreferences?: boolean;
  /** Invoke registered in-memory context-transition store resets without sweeping user preferences. */
  readonly clearTransitionStores?: boolean;
  /** Keep explicitly tagged `["public", ...]` pre-auth queries on in-session transitions. */
  readonly preservePublicQueries?: boolean;
}

const isolatedClients = new WeakSet<QueryClient>();

function readSafeModuleExport<T>(mod: object, key: string): T | undefined {
  try {
    if (!Object.prototype.hasOwnProperty.call(mod, key)) return undefined;
    return (mod as Record<string, unknown>)[key] as T | undefined;
  } catch {
    return undefined;
  }
}

function resetNavigationStoreForSecurityTransition(): void {
  const navState =
    typeof useNavigationStore?.getState === "function" ? useNavigationStore.getState() : null;
  navState?.clearRouteData?.();
  navState?.reset?.();
}

registerSessionCleanupCallback(resetNavigationStoreForSecurityTransition);
registerContextTransitionCleanupCallback(resetNavigationStoreForSecurityTransition);

const JWT_TENANT_CLAIM_KEYS = ["tenant_id", "tid", "tenantId"] as const;

type RoleEntry = string | { roleId?: string; roleName?: string; roleCode?: string };

interface StableHomeTenantIdentity {
  readonly namespace: "jwt" | "code";
  readonly value: string;
}

interface TrackedStoreSnapshot {
  isAuthenticated: boolean;
  actorKey: string | null;
  homeTenant: StableHomeTenantIdentity | null;
  permDigest: string;
  permissions: ReadonlySet<string>;
  roles: ReadonlySet<string>;
  restrictedFields: ReadonlyMap<string, ReadonlySet<string>>;
  requireMfaEnrollment: boolean;
  mustChangePassword: boolean;
}

function decodeJwtPayloadSafe(token: string | null | undefined): Record<string, unknown> | null {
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

/**
 * Resolves a tenant identity guaranteed not to rotate across `/auth/admin/principal` responses.
 * Uses the immutable raw GUID claim from the active in-memory JWT when available, falling back
 * to `tenantCode` rather than the randomized AES-GCM `user.tenantId` ciphertext.
 */
function resolveStableHomeTenant(
  state: Partial<ReturnType<typeof useAppStore.getState>>,
): StableHomeTenantIdentity | null {
  const token =
    typeof secureTokenService?.getAccessToken === "function"
      ? secureTokenService.getAccessToken()
      : null;
  const claims = decodeJwtPayloadSafe(token);
  if (claims) {
    for (const key of JWT_TENANT_CLAIM_KEYS) {
      const raw = claims[key];
      if (typeof raw === "string" && raw.trim().length > 0) {
        return { namespace: "jwt", value: raw.trim().toLowerCase() };
      }
    }
    return { namespace: "jwt", value: "platform" };
  }

  if (typeof state.tenantCode === "string" && state.tenantCode.trim().length > 0) {
    return { namespace: "code", value: state.tenantCode.trim().toLowerCase() };
  }
  return null;
}

function normalizeRoleIdentifier(role: RoleEntry): string {
  return typeof role === "string" ? role : role.roleCode || role.roleId || role.roleName || "";
}

function buildRestrictedFieldMap(
  restrictedFields: Record<string, readonly string[]> | null | undefined,
): ReadonlyMap<string, ReadonlySet<string>> {
  const map = new Map<string, ReadonlySet<string>>();
  if (
    !restrictedFields ||
    typeof restrictedFields !== "object" ||
    Array.isArray(restrictedFields)
  ) {
    return map;
  }
  for (const [resource, raw] of Object.entries(restrictedFields)) {
    const arr = Array.isArray(raw) ? raw : raw instanceof Set ? Array.from(raw) : null;
    if (arr) {
      map.set(resource, new Set(arr.map(String)));
    }
  }
  return map;
}

function isPermissionDowngrade(prev: TrackedStoreSnapshot, next: TrackedStoreSnapshot): boolean {
  for (const perm of prev.permissions) {
    if (!next.permissions.has(perm)) return true;
  }
  for (const role of prev.roles) {
    if (!next.roles.has(role)) return true;
  }
  for (const [resource, nextFields] of next.restrictedFields) {
    const prevFields = prev.restrictedFields.get(resource);
    for (const field of nextFields) {
      if (!prevFields?.has(field)) return true;
    }
  }
  return false;
}

function resolveActorKey(
  user: { username?: unknown; email?: unknown; id?: unknown } | null,
): string | null {
  if (!user) return null;
  if (typeof user.username === "string" && user.username.trim().length > 0) {
    return user.username.trim();
  }
  if (typeof user.email === "string" && user.email.trim().length > 0) {
    return user.email.trim();
  }
  if (typeof user.id === "string" && user.id.trim().length > 0) {
    return user.id.trim();
  }
  return null;
}

function captureSnapshot(
  state: ReturnType<typeof useAppStore.getState> | undefined,
): TrackedStoreSnapshot {
  const safe = state ?? ({} as Partial<ReturnType<typeof useAppStore.getState>>);
  const perms = Array.isArray(safe.permissions) ? safe.permissions : [];
  const roles = Array.isArray(safe.roles) ? safe.roles : [];
  return {
    isAuthenticated: Boolean(safe.isAuthenticated),
    actorKey: resolveActorKey(safe.user ?? null),
    homeTenant: resolveStableHomeTenant(safe),
    permDigest: computePermissionFingerprint(perms, roles, safe.restrictedFields),
    permissions: new Set(perms),
    roles: new Set(roles.map(normalizeRoleIdentifier).filter(Boolean)),
    restrictedFields: buildRestrictedFieldMap(safe.restrictedFields),
    requireMfaEnrollment: Boolean(safe.requireMfaEnrollment),
    mustChangePassword: Boolean(safe.mustChangePassword),
  };
}

let activePurgeDepth = 0;

/**
 * Deterministically fences late async results, cancels in-flight queries, removes cached
 * query/mutation entries, and clears unscoped Zustand/storage state for the supplied client.
 */
export function performUnifiedContextPurge(
  queryClient: QueryClient,
  reason: ContextPurgeReason,
  options: UnifiedContextPurgeOptions = {},
): number {
  const nextEpoch = advanceContextCacheEpoch();
  const clearAll = reason === "logout" || options.preservePublicQueries !== true;

  // Cancel first while epoch is already bumped so resolving promises reject with ContextScopeStaleError
  void queryClient.cancelQueries();

  if (clearAll) {
    queryClient.clear();
  } else {
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== "public",
    });
    queryClient.getMutationCache().clear();
  }

  const shouldClearStoresAndPrefs = options.clearStoresAndPreferences !== false;
  const shouldClearTransitionStores =
    shouldClearStoresAndPrefs || options.clearTransitionStores === true;
  if (shouldClearTransitionStores && activePurgeDepth === 0) {
    activePurgeDepth += 1;
    try {
      runContextTransitionCleanupCallbacks({ sweepPreferences: shouldClearStoresAndPrefs });
    } finally {
      activePurgeDepth -= 1;
    }
  } else if (shouldClearStoresAndPrefs) {
    sweepScopedPreferenceStorage();
  }

  return nextEpoch;
}

/**
 * Attaches idempotent 5-plane cache isolation listeners to a `QueryClient` instance.
 * Safe to invoke once at startup on the singleton `queryClient` or inside unit tests.
 */
export function ensureContextCacheIsolation(queryClient: QueryClient): () => void {
  if (typeof window === "undefined" || isolatedClients.has(queryClient)) {
    return () => {};
  }
  isolatedClients.add(queryClient);

  let previousSnapshot = captureSnapshot(
    typeof useAppStore?.getState === "function" ? useAppStore.getState() : undefined,
  );
  let lastBroadcastTenant: string | null | undefined = undefined;

  const unsubSessionCleanup = registerSessionCleanupCallback(() => {
    lastBroadcastTenant = undefined;
    performUnifiedContextPurge(queryClient, "logout", {
      // runSessionCleanupCallbacks() invokes runContextTransitionCleanupCallbacks() itself
      clearStoresAndPreferences: false,
      preservePublicQueries: false,
    });
  });

  const subscribeTenantChange = readSafeModuleExport<
    typeof ApiFactoryModule.subscribeTenantContextChange
  >(ApiFactoryModule, "subscribeTenantContextChange");
  const unsubTenantChange =
    typeof subscribeTenantChange === "function"
      ? subscribeTenantChange((nextTenant, previousTenant) => {
          const priorKnown = previousTenant !== undefined ? previousTenant : lastBroadcastTenant;
          lastBroadcastTenant = nextTenant;
          if (priorKnown !== undefined && priorKnown !== nextTenant) {
            performUnifiedContextPurge(queryClient, "tenant-switch", {
              clearStoresAndPreferences: true,
              preservePublicQueries: true,
            });
          }
        })
      : () => {};

  const unsubStore =
    typeof useAppStore?.subscribe === "function"
      ? useAppStore.subscribe((nextState) => {
          const nextSnapshot = captureSnapshot(nextState);
          const prev = previousSnapshot;
          previousSnapshot = nextSnapshot;

          if (prev.isAuthenticated && !nextSnapshot.isAuthenticated) {
            lastBroadcastTenant = undefined;
            performUnifiedContextPurge(queryClient, "logout", {
              clearStoresAndPreferences: true,
              preservePublicQueries: false,
            });
            return;
          }

          if (!nextSnapshot.isAuthenticated) {
            return;
          }

          if (prev.actorKey && nextSnapshot.actorKey && prev.actorKey !== nextSnapshot.actorKey) {
            performUnifiedContextPurge(queryClient, "actor-switch", {
              clearStoresAndPreferences: true,
              preservePublicQueries: true,
            });
            return;
          }

          if (
            prev.homeTenant &&
            nextSnapshot.homeTenant &&
            prev.homeTenant.namespace === nextSnapshot.homeTenant.namespace &&
            prev.homeTenant.value !== nextSnapshot.homeTenant.value
          ) {
            performUnifiedContextPurge(queryClient, "tenant-switch", {
              clearStoresAndPreferences: true,
              preservePublicQueries: true,
            });
            return;
          }

          if (prev.isAuthenticated && prev.permDigest !== nextSnapshot.permDigest) {
            const downgraded = isPermissionDowngrade(prev, nextSnapshot);
            performUnifiedContextPurge(queryClient, "permission-change", {
              clearStoresAndPreferences: false,
              clearTransitionStores: downgraded,
              preservePublicQueries: true,
            });
            if (!downgraded) {
              resetNavigationStoreForSecurityTransition();
            }
            return;
          }

          if (
            (!prev.requireMfaEnrollment && nextSnapshot.requireMfaEnrollment) ||
            (!prev.mustChangePassword && nextSnapshot.mustChangePassword)
          ) {
            performUnifiedContextPurge(queryClient, "permission-change", {
              clearStoresAndPreferences: true,
              preservePublicQueries: true,
            });
          }
        })
      : () => {};

  let unsubImpersonation: () => void = () => {};
  const authBroadcast = readSafeModuleExport<typeof BroadcastAuthModule.authBroadcast>(
    BroadcastAuthModule,
    "authBroadcast",
  );
  if (typeof window !== "undefined" && typeof authBroadcast?.onImpersonation === "function") {
    unsubImpersonation = authBroadcast.onImpersonation(() => {
      performUnifiedContextPurge(queryClient, "impersonation", {
        clearStoresAndPreferences: true,
        preservePublicQueries: false,
      });
    });
  }

  return () => {
    unsubSessionCleanup();
    unsubTenantChange();
    unsubStore();
    unsubImpersonation();
    isolatedClients.delete(queryClient);
  };
}
