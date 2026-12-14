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
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import * as TenantContextModule from "@core/providers/tenant-context-provider";
import { getContextCacheEpoch, subscribeContextCacheEpoch } from "./context-epoch-fence";
import {
  computePermissionFingerprint,
  resolveEffectiveQueryScope,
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

function readTenantContextInfoSafe(): {
  hasOptionalHook: boolean;
  contextType: string | null;
  isPlatform: boolean;
  isLoading: boolean;
} {
  try {
    const fn = (TenantContextModule as Record<string, unknown>)["useOptionalTenantContext"];
    if (typeof fn === "function") {
      const ctx = (
        fn as () => {
          contextType?: string | null;
          isPlatform?: boolean;
          isLoading?: boolean;
        } | null
      )();
      return {
        hasOptionalHook: Boolean(ctx),
        contextType: ctx?.contextType ?? null,
        isPlatform: Boolean(ctx?.isPlatform),
        isLoading: Boolean(ctx?.isLoading),
      };
    }
  } catch {
    // Fallback for mocked modules in unit tests
  }
  return { hasOptionalHook: false, contextType: null, isPlatform: false, isLoading: false };
}

function readImpersonatingSafe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
  } catch {
    return false;
  }
}

/**
 * React hook resolving the active 5-plane security scope for TanStack Query keys.
 */
export function useEffectiveQueryScope(
  options: EffectiveQueryScopeOptions = {},
): EffectiveQueryScopeState {
  const activeTenantId = useActiveTenantIdSafe();
  const tenantCtx = readTenantContextInfoSafe();
  const epoch = useSyncExternalStore(subscribeContextCacheEpoch, getContextCacheEpoch, () => 0);
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isAuthTransitioning = useAppStore((s) => s.isAuthTransitioning);
  const actorId = useAppStore(
    (s) =>
      s.user?.username?.trim() || s.user?.email?.trim() || (s.user?.id ? String(s.user.id) : null),
  );
  const permissions = useAppStore((s) => s.permissions);
  const roles = useAppStore((s) => s.roles);
  const restrictedFields = useAppStore((s) => s.restrictedFields);
  const isImpersonating = readImpersonatingSafe();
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
