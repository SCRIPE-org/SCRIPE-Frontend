/**
 * 5-Plane Context Cache Isolation Orchestrator (`UX-DEC-04` / `F-SEC-006`)
 *
 * Bridges TanStack Query, `broadcastTenantContext`, `useAppStore` security claims,
 * impersonation transitions, and the core cleanup registry without introducing cycles
 * or modifying feature modules directly (`FE-001` / `FE-039`).
 */
import type { QueryClient } from "@tanstack/react-query";
import * as BroadcastAuthModule from "@core/common/broadcast-auth";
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

interface TrackedStoreSnapshot {
  isAuthenticated: boolean;
  actorKey: string | null;
  homeTenantKey: string | null;
  permDigest: string;
  requireMfaEnrollment: boolean;
  mustChangePassword: boolean;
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
  return {
    isAuthenticated: Boolean(safe.isAuthenticated),
    actorKey: resolveActorKey(safe.user ?? null),
    homeTenantKey: safe.user?.tenantId ?? safe.tenantCode ?? null,
    permDigest: computePermissionFingerprint(safe.permissions, safe.roles, safe.restrictedFields),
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

  const shouldClearStores = options.clearStoresAndPreferences !== false;
  if (shouldClearStores && activePurgeDepth === 0) {
    activePurgeDepth += 1;
    try {
      runContextTransitionCleanupCallbacks();
    } finally {
      activePurgeDepth -= 1;
    }
  } else if (shouldClearStores) {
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
            prev.homeTenantKey &&
            nextSnapshot.homeTenantKey &&
            prev.homeTenantKey !== nextSnapshot.homeTenantKey
          ) {
            performUnifiedContextPurge(queryClient, "tenant-switch", {
              clearStoresAndPreferences: true,
              preservePublicQueries: true,
            });
            return;
          }

          if (prev.isAuthenticated && prev.permDigest !== nextSnapshot.permDigest) {
            performUnifiedContextPurge(queryClient, "permission-change", {
              clearStoresAndPreferences: false,
              preservePublicQueries: true,
            });
            resetNavigationStoreForSecurityTransition();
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
