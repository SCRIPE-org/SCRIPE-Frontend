/**
 * Context-safe module query scope hook (`FE-041` / `UX-DEC-04`).
 *
 * Bridges {@link useEffectiveQueryScope} to module ViewModels using the `tenantScope`
 * identifier required by `FE-041` while blocking unresolved hydration/auth transitions.
 */
"use client";

import * as TenantContextModule from "@core/providers/tenant-context-provider";
import { useAppStore } from "@core/store/useAppStore";
import {
  UNRESOLVED_SCOPE_SEGMENT,
  formatEffectiveScopeKey,
  useEffectiveQueryScope,
  type EffectiveQueryScopeOptions,
} from "./effective-query-scope";

/** Resolved scope snapshot consumed by feature-module TanStack Query ViewModels. */
export interface ModuleQueryScopeState {
  readonly tenantScope: string;
  readonly tenantSegment: string;
  readonly isScopeReady: boolean;
  readonly epoch: number;
}

function isTenantContextLoadingSafe(): boolean {
  try {
    const mod = TenantContextModule as Record<string, unknown>;
    const fn = mod["useOptionalTenantContext"];
    if (typeof fn === "function") {
      return Boolean((fn as () => { isLoading?: boolean } | null)()?.isLoading);
    }
  } catch {
    /* ignore mocked module lookup failures in isolated unit tests */
  }
  return false;
}

const STANDALONE_PLATFORM_SCOPE = formatEffectiveScopeKey({
  tenantScope: "platform",
  actorId: null,
  orgScope: null,
  permissionFingerprint: "0",
  isImpersonating: false,
});

/**
 * Returns a 5-plane `tenantScope` token (`t:...|a:...|o:...|p:...|i:...`) and readiness flag
 * for module `useQuery` hooks, blocking requests whenever auth or tenant context is settling.
 */
export function useModuleQueryScope(
  options: EffectiveQueryScopeOptions = {},
): ModuleQueryScopeState {
  const scopeState = useEffectiveQueryScope(options);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isAuthTransitioning = useAppStore((s) => s.isAuthTransitioning);
  const isTenantLoading = isTenantContextLoadingSafe();

  if (scopeState.isReady) {
    return {
      tenantScope: scopeState.scopeKey,
      tenantSegment: scopeState.tenantSegment,
      isScopeReady: true,
      epoch: scopeState.epoch,
    };
  }

  if (isAuthenticated || isAuthTransitioning || isTenantLoading || options.requireAuth) {
    return {
      tenantScope: UNRESOLVED_SCOPE_SEGMENT,
      tenantSegment: UNRESOLVED_SCOPE_SEGMENT,
      isScopeReady: false,
      epoch: scopeState.epoch,
    };
  }

  return {
    tenantScope: STANDALONE_PLATFORM_SCOPE,
    tenantSegment: "platform",
    isScopeReady: true,
    epoch: scopeState.epoch,
  };
}
