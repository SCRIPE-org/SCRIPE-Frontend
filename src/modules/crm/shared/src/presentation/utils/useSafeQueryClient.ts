"use client";

import { useContext } from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { queryClient as appQueryClient } from "@core/query-client";
import { UNRESOLVED_SCOPE_SEGMENT, useEffectiveQueryScope } from "@core/cache";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useAppStore } from "@core/store/useAppStore";

/**
 * Resolves the active TanStack QueryClient from React context or falls back to
 * the shared application QueryClient so ViewModels remain resilient in unit tests
 * that mount without an outer QueryClientProvider.
 * @returns Active QueryClient instance.
 */
export function useSafeQueryClient(): QueryClient {
  return useContext(QueryClientContext) ?? appQueryClient;
}

/**
 * Resolves the active 5-plane security scope, tenant, and user identifiers for query keys
 * and client storage isolation without falling back to leaked `"host"` or unresolved scopes.
 */
export function useCrmTenantScope(): {
  tenantId: string;
  userId: string;
  scopeKey: string;
  cacheScope: string;
  isScopeReady: boolean;
  epoch: number;
} {
  const scopeState = useEffectiveQueryScope();
  const contextTenantId = useCurrentTenantId();
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isAuthTransitioning = useAppStore((s) => s.isAuthTransitioning);
  const userTenantId = useAppStore((s) => s.user?.tenantId ?? null);
  const tenantCode = useAppStore((s) => s.tenantCode ?? null);
  const persistedUserId = useAppStore((s) =>
    s.user?.id
      ? String(s.user.id).trim()
      : s.user?.username?.trim() || s.user?.email?.trim() || "anon",
  );

  const userId = persistedUserId || scopeState.scope?.actorId || "anon";
  const requiresStrictHydration = Boolean(isAuthenticated || isAuthTransitioning);
  const tenantId = scopeState.isReady
    ? scopeState.tenantSegment
    : requiresStrictHydration
      ? UNRESOLVED_SCOPE_SEGMENT
      : contextTenantId || userTenantId || tenantCode || "platform";
  const scopeKey = `${tenantId}:${userId}`;
  const isScopeReady = requiresStrictHydration ? scopeState.isReady : true;

  return {
    tenantId,
    userId,
    scopeKey,
    cacheScope: scopeState.isReady ? scopeState.scopeKey : scopeKey,
    isScopeReady,
    epoch: scopeState.epoch,
  };
}
