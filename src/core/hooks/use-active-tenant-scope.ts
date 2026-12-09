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
        return (candidate as () => { currentTenant?: { id?: string | null } | null } | null)()?.currentTenant?.id ?? null;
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

/**
 * Stable TanStack Query key segment distinguishing platform scope from active tenant contexts.
 */
export function useActiveTenantScopeKey(fallback: string = "platform"): string {
  const activeTenantId = useActiveTenantIdSafe();
  return activeTenantId || fallback;
}
