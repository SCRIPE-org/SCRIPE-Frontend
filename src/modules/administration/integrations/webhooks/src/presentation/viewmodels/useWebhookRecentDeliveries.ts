/**
 * Tenant-scoped cross-endpoint recent deliveries hook.
 *
 * Powers the Command Center `Recent Deliveries` table and `Deliveries` / `Failed Events` tabs.
 * Gracefully degrades on HTTP 404/501 during staged rollout and evicts cached rows immediately
 * on access loss or HTTP 401/403.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { WebhookRecentDeliveryItem } from "../../domain/entities/Webhook";
import type { RecentDeliveryStatusFilter } from "../../domain/interfaces/IWebhookService";

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("status" in error && typeof error.status === "number") return error.status;
  if ("statusCode" in error && typeof error.statusCode === "number") return error.statusCode;
  if ("response" in error && error.response && typeof error.response === "object") {
    const response = error.response as Record<string, unknown>;
    if (typeof response.status === "number") return response.status;
  }
  return undefined;
}

export const webhookRecentDeliveriesKeys = {
  all: ["webhooks", "recent-deliveries"] as const,
  scoped: (tenantScope: string, status: RecentDeliveryStatusFilter, limit: number) =>
    ["webhooks", "recent-deliveries", status, limit, tenantScope] as const,
};

export interface UseWebhookRecentDeliveriesResult {
  items: WebhookRecentDeliveryItem[];
  totalCount: number;
  isLoading: boolean;
  isFetching: boolean;
  isUnavailable: boolean;
  isDenied: boolean;
  refetch: () => void;
}

export function useWebhookRecentDeliveries(
  status: RecentDeliveryStatusFilter = "all",
  limit = 20,
  canView = true,
): UseWebhookRecentDeliveriesResult {
  const { webhookRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const safeLimit = Math.min(50, Math.max(1, Math.round(limit)));
  const scopeKey = JSON.stringify([tenantScope, status, safeLimit]);
  const liveScopeRef = useRef(scopeKey);
  const [deniedScope, setDeniedScope] = useState<string | null>(null);
  const deniedForScope = deniedScope === scopeKey;

  useLayoutEffect(() => {
    liveScopeRef.current = scopeKey;
  }, [scopeKey]);

  const query = useQuery({
    queryKey: webhookRecentDeliveriesKeys.scoped(tenantScope, status, safeLimit),
    queryFn: async () => {
      try {
        return await webhookRepository.getRecentDeliveries({ status, limit: safeLimit });
      } catch (err) {
        const code = getHttpStatus(err);
        if ((code === 401 || code === 403) && liveScopeRef.current === scopeKey) {
          setDeniedScope(scopeKey);
        }
        throw err;
      }
    },
    enabled: canView && isScopeReady && !deniedForScope,
    staleTime: 20_000,
    retry: (count, err) => {
      const code = getHttpStatus(err);
      return code !== 401 && code !== 403 && code !== 404 && code !== 501 && count < 1;
    },
    refetchOnWindowFocus: false,
  });

  const code = getHttpStatus(query.error);
  const isDenied = deniedForScope || code === 401 || code === 403;
  const isUnavailable = !isDenied && (code === 404 || code === 501);

  useLayoutEffect(() => {
    if ((canView && !isDenied) || !isScopeReady) return;
    const filters = {
      queryKey: webhookRecentDeliveriesKeys.all,
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [canView, isDenied, isScopeReady, queryClient, tenantScope]);

  const data = canView && !isDenied && !isUnavailable ? query.data : undefined;

  return {
    items: data?.items ?? [],
    totalCount: data?.totalCount ?? 0,
    isLoading: canView && query.isLoading,
    isFetching: canView && query.isFetching,
    isUnavailable: canView && isUnavailable,
    isDenied: canView && isDenied,
    refetch: () => {
      if (!canView || !isScopeReady) return;
      if (deniedForScope) setDeniedScope(null);
      void query.refetch();
    },
  };
}
