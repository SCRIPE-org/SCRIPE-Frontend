/**
 * CustomerAccountSubscriptions ViewModel
 * TenantId is resolved server-side from JWT context.
 *
 * GAP-3 fix: adds availableCustomerAccounts (server-search) and availablePlans (static list)
 * to drive the Create form's searchable selectors instead of raw text inputs.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { entitlementsContainer } from "@modules/entitlements/di";
import type { CustomerAccountSubscription } from "../../domain/entities/CustomerAccountSubscription";
import type {
  CreateCustomerAccountSubscriptionRequest,
  ChangePlanRequest,
} from "../../domain/entities/CustomerAccountSubscriptionRequests";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { FieldOption } from "@core/ui/forms/generic-form";

/**
 * React hook/ViewModel orchestrating state and data flows for customer account subscriptions view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useCustomerAccountSubscriptionsViewModel() {
  const { success, error } = useEnhancedToast();
  const { customerAccountSubscriptionRepository, tenantPlanRepository } = entitlementsContainer;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const queryKey = ["entitlements", "customer-account-subscriptions"];

  const vm = useCrudViewModel<CustomerAccountSubscription, CreateCustomerAccountSubscriptionRequest, ChangePlanRequest>(
    queryKey,
    {
      getAll: async (params) => {
        const res = await customerAccountSubscriptionRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
        });
        return {
          items: res.items || [],
          pagination: {
            itemsCount: res.totalCount,
            pageSize: params.pageSize,
            page: params.page,
            pagesCount: res.totalPages,
          },
        };
      },
      create: async (data) => {
        const id = await customerAccountSubscriptionRepository.create(data);
        // No manual success() here on purpose -- deferSuccessEffects (below) holds
        // the toast until GenericCrudView confirms the custom-field save (if any)
        // also succeeded; firing it here unconditionally would defeat that.
        return { id } as unknown as CustomerAccountSubscription;
      },
      update: async (id, data) => {
        await customerAccountSubscriptionRepository.changePlan(id, {
          newTenantPlanId: data.newTenantPlanId,
          billingCycle: data.billingCycle,
          reason: data.reason,
        });
        return customerAccountSubscriptionRepository.getById(id);
      },
    },
    { deferSuccessEffects: true },
  );

  // ── Available Plans (static list for the Create form plan selector) ──────────
  // Plans are a relatively small set (rarely > 20 per tenant) — fetch all upfront.
  const { data: plansData } = useQuery({
    queryKey: ["entitlements", "tenant-plans", "options"],
    queryFn: () => tenantPlanRepository.getAll({ page: 1, pageSize: 100 }),
    staleTime: 5 * 60 * 1000, // 5-minute cache — plans don't change often
  });

  const availablePlans: FieldOption[] = (plansData?.items ?? [])
    .filter((p) => p.isActive)
    .map((p) => ({
      value: p.id,
      label: `${p.name} (${p.supportedCycles.join(", ") || "No cycles"} · ${p.formattedStartingPrice})`,
    }));

  // Keep the customer account ID unchanged when displaying the search results.
  const searchCustomerAccounts = async (query: string): Promise<FieldOption[]> => {
    if (!query || query.trim().length < 2) return [];
    try {
      const accounts = await customerAccountSubscriptionRepository.searchCustomerAccounts(query);
      return accounts.map(({ id, name, username, email }) => {
        const title = name || username || email;
        const detail = email || username;
        return {
          value: id,
          label: detail && detail !== title ? `${title} (${detail})` : title,
        };
      });
    } catch {
      return [];
    }
  };

  // ── Cancel Mutation ──────────────────────────────────────────────────────────
  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await customerAccountSubscriptionRepository.cancel(id);
    },
    onSuccess: () => {
      success({
        title: t("entitlements.customerAccountSubscriptions.cancelled"),
        description: t("entitlements.customerAccountSubscriptions.cancelledDesc"),
      });
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      error({
        title: t("common.error"),
        description: t("entitlements.customerAccountSubscriptions.cancelFailed"),
      });
    },
  });

  // ── Renew Mutation ───────────────────────────────────────────────────────────
  const renewMutation = useMutation({
    mutationFn: async (id: string) => {
      await customerAccountSubscriptionRepository.renew(id);
    },
    onSuccess: () => {
      success({
        title: t("entitlements.customerAccountSubscriptions.renewed"),
        description: t("entitlements.customerAccountSubscriptions.renewedDesc"),
      });
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      error({
        title: t("common.error"),
        description: t("entitlements.customerAccountSubscriptions.renewFailed"),
      });
    },
  });

  // ── GetById (full detail fetch for custom view modal) ──
  const getById = async (id: string): Promise<CustomerAccountSubscription | null> => {
    try {
      return await customerAccountSubscriptionRepository.getById(id);
    } catch {
      return null;
    }
  };

  return {
    ...vm,
    availablePlans,
    searchCustomerAccounts,
    getById,
    cancelSubscription: (id: string) => cancelMutation.mutate(id),
    renewSubscription: (id: string) => renewMutation.mutate(id),
    isCancelling: cancelMutation.isPending,
    isRenewing: renewMutation.isPending,
  };
}
