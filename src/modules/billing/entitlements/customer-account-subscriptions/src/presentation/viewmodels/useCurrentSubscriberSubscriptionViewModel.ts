/**
 * useCurrentSubscriberSubscriptionViewModel — subscriber self-service viewmodel for the
 * caller's own CustomerAccountSubscription record (distinct from the tenant-level
 * TenantSubscription behind useCurrentTenantSubscriptionViewModel).
 */
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { entitlementsContainer } from "@modules/entitlements/di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";

const QUERY_KEY = ["customer-account-subscriptions", "current"];

/**
 * Documentation for module export
 */
export function useCurrentSubscriberSubscriptionViewModel() {
  const { customerAccountSubscriptionRepository } = entitlementsContainer;
  const { t } = useI18n();
  const { success, error: toastError } = useEnhancedToast();
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const {
    data: subscription,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [...QUERY_KEY, tenantScope],
    queryFn: () => customerAccountSubscriptionRepository.getCurrentSubscription(),
    enabled: isScopeReady,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const cancelMutation = useMutation({
    mutationFn: () => customerAccountSubscriptionRepository.cancelCurrent(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      success({
        title: t("entitlements.mySubscription.cancelled"),
        description: t("entitlements.mySubscription.cancelledDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  return {
    subscription,
    isLoading,
    error,
    refetch,
    hasSubscription: !!subscription,
    cancel: () => cancelMutation.mutate(),
    isCancelling: cancelMutation.isPending,
  };
}
