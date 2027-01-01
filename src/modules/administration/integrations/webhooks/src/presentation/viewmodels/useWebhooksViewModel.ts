/**
 * Webhooks List ViewModel
 *
 * Orchestrates the webhook subscription list page.
 * Uses useCrudViewModel for standard CRUD and additional
 * custom operations for toggle, status filtering, and cache hygiene.
 */
"use client";

import { useCallback, useLayoutEffect, useState } from "react";
import { integrationsContainer } from "@modules/integrations/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import type { WebhookSubscriptionListItem } from "../../domain/entities/Webhook";
import type { WebhookEnvironment } from "../../domain/entities/WebhookMetadata";
import type {
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from "../../domain/entities/WebhookRequests";
import { qk } from "@core/common/query-keys";
import { webhookDashboardKeys } from "./useWebhookDashboardSummary";
import { webhookRecentDeliveriesKeys } from "./useWebhookRecentDeliveries";

export type WebhookStatusFilter = "all" | "active" | "auto_disabled" | "inactive";
export type WebhookEnvironmentFilter = "all" | WebhookEnvironment;

// Backward-compatible local keys (delegates to qk factory)
/**
 * Exported constant defining parameters and fields for webhook keys configurations.
 */
export const webhookKeys = {
  all: qk.webhooks.all,
  list: (filters: Record<string, unknown>) => qk.webhooks.list(filters),
  detail: (id: string) => qk.webhooks.detail(id),
  deliveries: (id: string, params?: Record<string, unknown>) => qk.webhooks.deliveries(id, params),
  events: ["webhooks", "events"] as const,
  health: ["webhooks", "health"] as const,
};

/**
 * React hook/ViewModel orchestrating state and data flows for webhooks view model.
 * Manages TanStack Query hooks, query cache keys, access-loss cache purging, and repository fetch requests.
 */
export function useWebhooksViewModel(canView: boolean = true) {
  const { webhookRepository } = integrationsContainer;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { tenantScope, tenantSegment, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const { success, error: toastError } = useEnhancedToast();
  const [statusFilter, setStatusFilterState] = useState<WebhookStatusFilter>("all");
  const [environmentFilter, setEnvironmentFilterState] = useState<WebhookEnvironmentFilter>("all");

  // Drop cached list and health rows for this tenant scope as soon as view access is lost.
  useLayoutEffect(() => {
    if (canView || !isScopeReady) return;
    queryClient.removeQueries({
      queryKey: qk.webhooks.lists(),
      predicate: ({ queryKey }) => {
        const tenantIdx = queryKey.indexOf("__tenant");
        if (tenantIdx !== -1 && queryKey[tenantIdx + 1] !== tenantSegment) return false;
        const scopeIdx = queryKey.indexOf("__scope");
        return scopeIdx === -1 || queryKey[scopeIdx + 1] === tenantScope;
      },
    });
    queryClient.removeQueries({
      queryKey: [...webhookKeys.health, tenantScope],
      exact: true,
    });
  }, [canView, isScopeReady, queryClient, tenantScope, tenantSegment]);

  // ============ Core CRUD ViewModel ============
  const vm = useCrudViewModel<
    WebhookSubscriptionListItem,
    CreateWebhookRequest,
    UpdateWebhookRequest
  >(
    [...qk.webhooks.lists(), statusFilter, environmentFilter],
    {
      getAll: async (params) => {
        const res = await webhookRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
          isActive: statusFilter === "all" ? undefined : statusFilter === "active",
          environment: environmentFilter === "all" ? undefined : environmentFilter,
        });
        return {
          items: res.items || [],
          pagination: {
            itemsCount: res.totalCount,
            pageSize: params.pageSize,
            page: params.page,
            pagesCount: Math.ceil(res.totalCount / params.pageSize),
          },
        };
      },
      create: async (data: CreateWebhookRequest) => {
        const result = await webhookRepository.create(data);
        void queryClient.invalidateQueries({
          queryKey: webhookDashboardKeys.all,
          predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        });
        success({
          title: t("webhooks.created"),
          description: t("webhooks.createdDesc"),
        });
        // Strip the one-time secret so useCrudViewModel's MutationCache never retains it.
        const sanitized =
          result && typeof result.copyWith === "function"
            ? result.copyWith({ secret: "" })
            : { ...result, secret: "" };
        return sanitized as unknown as WebhookSubscriptionListItem;
      },
      update: async (id: string, data: UpdateWebhookRequest) => {
        if ("environment" in data) {
          throw new Error("Webhook environment cannot be changed after creation.");
        }
        await webhookRepository.update(id, data);
        void queryClient.invalidateQueries({
          queryKey: webhookDashboardKeys.all,
          predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        });
        success({
          title: t("webhooks.updated"),
          description: t("webhooks.updatedDesc"),
        });
        return {} as WebhookSubscriptionListItem;
      },
      delete: async (id: string) => {
        await webhookRepository.remove(id);
        void queryClient.invalidateQueries({
          queryKey: webhookDashboardKeys.all,
          predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
        });
        success({
          title: t("webhooks.deleted"),
          description: t("webhooks.deletedDesc"),
        });
      },
    },
    { enabled: canView },
  );

  const setStatusFilter = useCallback(
    (next: WebhookStatusFilter) => {
      setStatusFilterState(next);
      vm.changePage(1);
    },
    [vm],
  );

  const setEnvironmentFilter = useCallback(
    (next: WebhookEnvironmentFilter) => {
      setEnvironmentFilterState(next);
      vm.changePage(1);
    },
    [vm],
  );

  // ============ Toggle Mutation — Optimistic Update ============
  const toggleMutation = useMutation({
    mutationFn: (id: string) => webhookRepository.toggle(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: qk.webhooks.all });
      const previousData = queryClient.getQueriesData({ queryKey: qk.webhooks.lists() });
      // Optimistically flip isActive on the matching webhook in all list caches
      queryClient.setQueriesData({ queryKey: qk.webhooks.lists() }, (old: unknown) => {
        if (!old || typeof old !== "object") return old;
        const data = old as { items?: Array<{ id: string; isActive: boolean }> };
        if (!data.items) return old;
        return {
          ...data,
          items: data.items.map((item) =>
            item.id === id ? { ...item, isActive: !item.isActive } : item,
          ),
        };
      });
      return { previousData };
    },
    onError: (err: Error, _, context?: { previousData: [readonly unknown[], unknown][] }) => {
      // Roll back all list caches
      context?.previousData?.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      toastError({ title: t("common.error"), description: err.message });
    },
    onSuccess: () => {
      success({
        title: t("webhooks.toggled"),
        description: t("webhooks.toggledDesc"),
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: qk.webhooks.all });
      void queryClient.invalidateQueries({
        queryKey: webhookDashboardKeys.all,
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
      });
    },
  });

  // ============ Replay Active Dead Letters Mutation ============
  const replayActiveMutation = useMutation({
    mutationFn: async (subscriptionIds: string[]) => {
      let replayed = 0;
      for (const id of subscriptionIds) {
        try {
          await webhookRepository.replayAllDeadLetters(id);
          replayed += 1;
        } catch {
          // Continue remaining endpoints cleanly (e.g. inactive 409 skip).
        }
      }
      return replayed;
    },
    onSuccess: (count) => {
      void queryClient.invalidateQueries({ queryKey: qk.webhooks.all });
      void queryClient.invalidateQueries({
        queryKey: webhookRecentDeliveriesKeys.all,
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
      });
      void queryClient.invalidateQueries({
        queryKey: webhookDashboardKeys.all,
        predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
      });
      if (count > 0) {
        success({
          title: t("webhooks.flagship.commandCenter.replayEvents"),
          description: t("webhooks.flagship.commandCenter.replayDone", { count }),
        });
      } else {
        success({
          title: t("webhooks.flagship.commandCenter.replayEvents"),
          description: t("webhooks.flagship.commandCenter.replayNone"),
        });
      }
    },
    onError: (err: Error) => {
      toastError({ title: t("common.error"), description: err.message });
    },
  });

  // ============ Health Summary Query ============
  const { data: healthSummary, isLoading: isLoadingHealth } = useQuery({
    queryKey: [...webhookKeys.health, tenantScope],
    queryFn: () => webhookRepository.getHealthSummary(),
    enabled: canView && isScopeReady,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });

  // ============ Config Base ============
  const getConfigBase = useCallback(
    (): Partial<CrudConfig<WebhookSubscriptionListItem>> => ({
      createFields: [
        {
          name: "url",
          label: t("webhooks.url"),
          type: "text" as const,
          placeholder: t("webhooks.urlPlaceholder"),
          required: true,
        },
        {
          name: "description",
          label: t("webhooks.description_field"),
          type: "text" as const,
          placeholder: t("webhooks.descriptionPlaceholder"),
        },
        {
          name: "events",
          label: t("webhooks.events"),
          type: "multi-select" as const,
          placeholder: t("webhooks.selectEvents"),
          required: true,
          options: [], // Will be populated by EventTypePicker component
        },
      ],
      editFields: [
        {
          name: "url",
          label: t("webhooks.url"),
          type: "text" as const,
          placeholder: t("webhooks.urlPlaceholder"),
        },
        {
          name: "description",
          label: t("webhooks.description_field"),
          type: "text" as const,
          placeholder: t("webhooks.descriptionPlaceholder"),
        },
      ],
      createInitialValues: {
        url: "",
        description: "",
        events: [] as string[],
      },
      editInitialValues: (item: WebhookSubscriptionListItem) => ({
        id: item.id,
        url: item.url,
        description: item.description || "",
      }),
      getItemDisplayName: (item: WebhookSubscriptionListItem) => item.description || item.url,
      deleteService: async (id: string) => {
        await webhookRepository.remove(id);
      },
      permissions: {
        canCreate: "webhooks.create",
        canUpdate: "webhooks.update",
        canDelete: "webhooks.delete",
      },
    }),
    [t, webhookRepository],
  );

  return {
    vm: canView
      ? vm
      : {
          ...vm,
          items: [],
          pagination: { itemsCount: 0, pageSize: vm.pageSize, page: vm.page, pagesCount: 0 },
          loading: false,
          isFetching: false,
          error: null,
        },
    statusFilter,
    setStatusFilter,
    environmentFilter,
    setEnvironmentFilter,
    getConfigBase,
    handleToggle: (id: string) => {
      if (canView) toggleMutation.mutate(id);
    },
    handleReplayActive: (subscriptionIds: string[]) => {
      if (canView && subscriptionIds.length > 0) replayActiveMutation.mutate(subscriptionIds);
    },
    isReplayingActive: replayActiveMutation.isPending,
    isToggling: toggleMutation.isPending,
    healthSummary: canView ? (healthSummary ?? null) : null,
    isLoadingHealth: canView ? isLoadingHealth : false,
    t,
  };
}
