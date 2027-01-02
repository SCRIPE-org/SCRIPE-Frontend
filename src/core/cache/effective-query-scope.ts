/**
 * Canonical 5-Plane Effective Query Security Scope Hook (`UX-DEC-04` / `FE-041`)
 *
 * Computes deterministic TanStack Query scope tuples across tenant, actor, org/branch,
 * permission/FLS fingerprint, and impersonation while gating unresolved auth/hydration states.
 */
"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import * as ActiveTenantScopeModule from "@core/hooks/use-active-tenant-scope";
import * as TenantContextModule from "@core/providers/tenant-context-provider";
import { getContextCacheEpoch, subscribeContextCacheEpoch } from "./context-epoch-fence";
import {
  computePermissionFingerprint,
  deriveTenantContextPlatformInfo,
  resolveEffectiveQueryScope,
  unwrapStoreActorId,
  unwrapStoreSelectorArray,
  unwrapStoreSelectorBool,
  unwrapStoreSelectorRecord,
  type EffectiveQueryScopeOptions,
  type EffectiveQueryScopeState,
} from "./effective-scope-math";

export {
  UNRESOLVED_SCOPE_SEGMENT,
  computePermissionFingerprint,
  formatEffectiveScopeKey,
  resolveEffectiveQueryScope,
  keepPreviousDataWithinScope,
  type EffectiveQueryScope,
  type EffectiveQueryScopeState,
  type EffectiveQueryScopeOptions,
} from "./effective-scope-math";

function useStableTenantScopeWithFallback(): string | null {
  const mod = ActiveTenantScopeModule as Record<string, unknown>;
  if (
    Object.prototype.hasOwnProperty.call(mod, "useStableTenantScopeIdSafe") &&
    typeof mod["useStableTenantScopeIdSafe"] === "function"
  ) {
    return (mod["useStableTenantScopeIdSafe"] as () => string | null)();
  }
  return ActiveTenantScopeModule.useActiveTenantIdSafe();
}

function readTenantContextInfoSafe() {
  try {
    const mod = TenantContextModule as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(mod, "useOptionalTenantContext")) {
      const fn = mod["useOptionalTenantContext"];
      if (typeof fn === "function") {
        return deriveTenantContextPlatformInfo((fn as () => unknown)());
      }
    }
  } catch {
    // Fallback for mocked modules in unit tests
  }
  return deriveTenantContextPlatformInfo(null);
}

function readImpersonatingSafe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
  } catch {
    return false;
  }
}

/** Keep the stable login identity across ciphertext rotation, but separate account families. */
export function selectScopedActorKey(
  state: Pick<ReturnType<typeof useAppStore.getState>, "user" | "principalType">,
): string | null {
  const actor = unwrapStoreActorId(state);
  return actor ? `${actor}:${state.principalType ?? "unknown"}` : null;
}

/**
 * React hook resolving the active 5-plane security scope for TanStack Query keys.
 */
export function useEffectiveQueryScope(
  options: EffectiveQueryScopeOptions = {},
): EffectiveQueryScopeState {
  const activeTenantId = useStableTenantScopeWithFallback();
  const tenantCtx = readTenantContextInfoSafe();
  const epoch = useSyncExternalStore(subscribeContextCacheEpoch, getContextCacheEpoch, () => 0);
  const hasHydrated = unwrapStoreSelectorBool(
    useAppStore((s) => s._hasHydrated),
    "_hasHydrated",
  );
  const isAuthenticated = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthenticated),
    "isAuthenticated",
  );
  const isAuthTransitioning = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthTransitioning),
    "isAuthTransitioning",
  );
  const actorId = unwrapStoreActorId(useAppStore(selectScopedActorKey));
  const permissions = unwrapStoreSelectorArray<string>(
    useAppStore((s) => s.permissions),
    "permissions",
  );
  const roles = unwrapStoreSelectorArray<{ roleId?: string; roleName?: string; roleCode?: string }>(
    useAppStore((s) => s.roles),
    "roles",
  );
  const restrictedFields = unwrapStoreSelectorRecord(
    useAppStore((s) => s.restrictedFields),
    "restrictedFields",
  );
  const serverIsImpersonating = useAppStore((s) =>
    typeof s.user?.isImpersonating === "boolean" ? s.user.isImpersonating : null,
  );
  const isImpersonating = !isAuthenticated
    ? false
    : serverIsImpersonating !== null
      ? serverIsImpersonating
      : readImpersonatingSafe();
  const permDigest = useMemo(
    () =>
      options.includePermissions !== false
        ? computePermissionFingerprint(permissions, roles, restrictedFields)
        : "0",
    [options.includePermissions, permissions, roles, restrictedFields],
  );

  return useMemo(() => {
    const resolved = resolveEffectiveQueryScope({
      activeTenantId,
      isTenantContextLoading: tenantCtx.isLoading,
      isPlatformContext: tenantCtx.isPlatform || tenantCtx.contextType === "platform",
      hasTenantContextProvider: tenantCtx.hasOptionalHook,
      isAuthenticated,
      hasHydrated,
      isAuthTransitioning,
      actorId,
      permissionFingerprint: permDigest,
      isImpersonating,
      orgScope: options.orgScope ?? null,
      requireAuth: options.requireAuth,
    });
    return resolved.epoch === epoch ? resolved : { ...resolved, epoch };
  }, [
    activeTenantId,
    tenantCtx.isLoading,
    tenantCtx.isPlatform,
    tenantCtx.contextType,
    tenantCtx.hasOptionalHook,
    isAuthenticated,
    hasHydrated,
    isAuthTransitioning,
    actorId,
    permDigest,
    isImpersonating,
    options.orgScope,
    options.requireAuth,
    epoch,
  ]);
}
