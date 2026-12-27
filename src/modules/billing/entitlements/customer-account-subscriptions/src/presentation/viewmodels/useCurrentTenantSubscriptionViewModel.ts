/**
 * useCurrentTenantSubscriptionViewModel — Tenant admin self-service subscription viewmodel.
 *
 * Fetches the current tenant's ACTIVE subscription (Tier 1 — TenantSubscription)
 * via the /subscriptions/current-tenant endpoint. This uses the JWT tenant context,
 * so it works correctly for both direct tenant admins and impersonated sessions.
 */
"use client";

import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { entitlementsContainer } from "@modules/entitlements/di";

/**
 * React hook/ViewModel orchestrating state and data flows for the current tenant subscription view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useCurrentTenantSubscriptionViewModel() {
  const { subscriptionRepository } = entitlementsContainer;
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const queryKey = ["tenant-subscription", "current-tenant", tenantScope] as const;

  const {
    data: subscription,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: () => subscriptionRepository.getCurrentTenantSubscription(),
    enabled: isScopeReady,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return {
    subscription: subscription ?? null,
    isLoading,
    error,
    refetch,
    hasSubscription: !!subscription,
  };
}
