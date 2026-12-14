"use client";

import {
  deriveTenantContextPlatformInfo,
  unwrapStoreSelectorBool,
} from "@core/cache/effective-scope-math";
import { useAppStore } from "@core/store/useAppStore";
import * as TenantContextModule from "@core/providers/tenant-context-provider";

function resolveCurrentTenantIdSafe(): string | null {
  try {
    const mod = TenantContextModule as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(mod, "useCurrentTenantId")) {
      const candidate = mod["useCurrentTenantId"];
      if (typeof candidate === "function") {
        return (candidate as () => string | null)();
      }
    }
    if (Object.prototype.hasOwnProperty.call(mod, "useOptionalTenantContext")) {
      const candidate = mod["useOptionalTenantContext"];
      if (typeof candidate === "function") {
        return (
          (candidate as () => { currentTenant?: { id?: string | null } | null } | null)()
            ?.currentTenant?.id ?? null
        );
      }
    }
  } catch {
    /* ignore mocked module lookup failures in isolated unit tests */
  }
  return null;
}

/**
 * Resolves the active tenant ID (`currentTenant?.id ?? user?.tenantId ?? null`) without throwing
 * when rendered outside `TenantContextProvider`.
 */
export function useActiveTenantIdSafe(): string | null {
  const rawUserTenantId: unknown = useAppStore((s) => s.user?.tenantId ?? null);
  const userTenantId =
    typeof rawUserTenantId === "string"
      ? rawUserTenantId
      : rawUserTenantId && typeof rawUserTenantId === "object" && "user" in rawUserTenantId
        ? ((rawUserTenantId as { user?: { tenantId?: string | null } }).user?.tenantId ?? null)
        : null;
  const contextTenantId = resolveCurrentTenantIdSafe();
  return contextTenantId ?? userTenantId;
}

const UNRESOLVED_TENANT_SCOPE = "__unresolved__";

function readTenantLoadingStateSafe() {
  try {
    const mod = TenantContextModule as Record<string, unknown>;
    if (Object.prototype.hasOwnProperty.call(mod, "useOptionalTenantContext")) {
      const candidate = mod["useOptionalTenantContext"];
      if (typeof candidate === "function") {
        return deriveTenantContextPlatformInfo((candidate as () => unknown)());
      }
    }
  } catch {
    /* ignore mocked module lookup failures in isolated unit tests */
  }
  return deriveTenantContextPlatformInfo(null);
}

/**
 * Stable TanStack Query key segment distinguishing platform scope from active tenant contexts.
 * Returns `"__unresolved__"` when an authenticated or loading context has not yet settled.
 */
export function useActiveTenantScopeKey(fallback: string = "platform"): string {
  const activeTenantId = useActiveTenantIdSafe();
  const isAuthenticated = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthenticated),
    "isAuthenticated",
  );
  const hasHydrated = unwrapStoreSelectorBool(
    useAppStore((s) => s._hasHydrated),
    "_hasHydrated",
  );
  const isAuthTransitioning = unwrapStoreSelectorBool(
    useAppStore((s) => s.isAuthTransitioning),
    "isAuthTransitioning",
  );
  const tenantState = readTenantLoadingStateSafe();

  if (activeTenantId) {
    return activeTenantId;
  }
  if (isAuthTransitioning || tenantState.isLoading) {
    return UNRESOLVED_TENANT_SCOPE;
  }
  if (
    isAuthenticated &&
    (!hasHydrated || (tenantState.hasOptionalHook && !tenantState.isPlatform))
  ) {
    return UNRESOLVED_TENANT_SCOPE;
  }
  return fallback;
}
