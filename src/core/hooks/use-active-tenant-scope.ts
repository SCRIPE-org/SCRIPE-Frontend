"use client";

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
  const userTenantId = useAppStore((s) => s.user?.tenantId ?? null);
  const contextTenantId = resolveCurrentTenantIdSafe();
  return contextTenantId ?? userTenantId;
}

const UNRESOLVED_TENANT_SCOPE = "__unresolved__";

function readTenantLoadingStateSafe(): {
  hasOptionalHook: boolean;
  isLoading: boolean;
  isPlatform: boolean;
} {
  try {
    const mod = TenantContextModule as Record<string, unknown>;
    const candidate = mod["useOptionalTenantContext"];
    if (typeof candidate === "function") {
      const ctx = (
        candidate as () => {
          isLoading?: boolean;
          isPlatform?: boolean;
          contextType?: string | null;
        } | null
      )();
      return {
        hasOptionalHook: Boolean(ctx),
        isLoading: Boolean(ctx?.isLoading),
        isPlatform: Boolean(ctx?.isPlatform || ctx?.contextType === "platform"),
      };
    }
  } catch {
    /* ignore mocked module lookup failures in isolated unit tests */
  }
  return { hasOptionalHook: false, isLoading: false, isPlatform: false };
}

/**
 * Stable TanStack Query key segment distinguishing platform scope from active tenant contexts.
 * Returns `"__unresolved__"` when an authenticated or loading context has not yet settled.
 */
export function useActiveTenantScopeKey(fallback: string = "platform"): string {
  const activeTenantId = useActiveTenantIdSafe();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const hasHydrated = useAppStore((s) => s._hasHydrated);
  const isAuthTransitioning = useAppStore((s) => s.isAuthTransitioning);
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
