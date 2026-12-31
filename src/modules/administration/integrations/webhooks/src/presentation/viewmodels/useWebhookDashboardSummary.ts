/**
 * Tenant-scoped Webhook Dashboard Summary ViewModel.
 *
 * Powers the 5 flagship KPI cards (with inline ECharts sparkline), Auto-Disabled quick filter,
 * Deliveries (30d) table bars, and the Bottom 3-Card Intelligence Deck.
 * Degrades gracefully when the backend endpoint returns 404/501 during staged rollout
 * and purges cached entries for the active tenant scope immediately on access loss.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { WebhookEnvironment } from "../../domain/entities/WebhookMetadata";
import type {
  WebhookDashboardSummary,
  WebhookEndpointUsageItem,
} from "../../domain/entities/WebhookDashboard";

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("status" in error && typeof error.status === "number") return error.status;
  if ("statusCode" in error && typeof error.statusCode === "number") return error.statusCode;
  if ("details" in error && error.details && typeof error.details === "object") {
    const details = error.details as Record<string, unknown>;
    if (typeof details.statusCode === "number") return details.statusCode;
    if (typeof details.status === "number") return details.status;
  }
  if ("response" in error && error.response && typeof error.response === "object") {
    const response = error.response as Record<string, unknown>;
    if (typeof response.status === "number") return response.status;
  }
  return undefined;
}

function isNonRetryableStatus(status: number | undefined): boolean {
  return status === 401 || status === 403 || status === 404 || status === 501;
}

export const webhookDashboardKeys = {
  all: ["webhooks", "dashboard-summary"] as const,
  scoped: (tenantScope: string, days: number, environment?: WebhookEnvironment) =>
    ["webhooks", "dashboard-summary", days, environment ?? "all", tenantScope] as const,
};

export interface UseWebhookDashboardSummaryResult {
  summary: WebhookDashboardSummary | null;
  usageByWebhookId: ReadonlyMap<string, WebhookEndpointUsageItem>;
  autoDisabledIds: ReadonlySet<string>;
  isLoading: boolean;
  isFetching: boolean;
  isUnavailable: boolean;
  isDenied: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useWebhookDashboardSummary(
  days = 30,
  environment?: WebhookEnvironment,
  canView = true,
): UseWebhookDashboardSummaryResult {
  const { webhookRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const clampedDays = Math.min(90, Math.max(1, Number.isFinite(days) ? Math.round(days) : 30));
  const scopeKey = JSON.stringify([tenantScope, clampedDays, environment ?? "all"]);
  const liveScopeRef = useRef(scopeKey);
  const [deniedState, setDeniedState] = useState<{ scopeKey: string; error: Error } | null>(null);
  const deniedForScope = deniedState?.scopeKey === scopeKey;

  useLayoutEffect(() => {
    liveScopeRef.current = scopeKey;
  }, [scopeKey]);

  const query = useQuery({
    queryKey: webhookDashboardKeys.scoped(tenantScope, clampedDays, environment),
    queryFn: async () => {
      try {
        return await webhookRepository.getDashboardSummary({
          days: clampedDays,
          environment,
        });
      } catch (err) {
        const status = getHttpStatus(err);
        if ((status === 401 || status === 403) && liveScopeRef.current === scopeKey) {
          setDeniedState({
            scopeKey,
            error: err instanceof Error ? err : new Error("Access denied"),
          });
        }
        throw err;
      }
    },
    enabled: canView && isScopeReady && !deniedForScope,
    staleTime: 30_000,
    retry: (failureCount, err) => !isNonRetryableStatus(getHttpStatus(err)) && failureCount < 1,
    refetchOnWindowFocus: false,
  });

  const status = getHttpStatus(query.error);
  const isDenied = deniedForScope || status === 401 || status === 403;
  const isUnavailable = !isDenied && (status === 404 || status === 501);

  // Fail closed on client access loss or HTTP 401/403: evict active tenant scope only.
  useLayoutEffect(() => {
    if ((canView && !isDenied) || !isScopeReady) return;
    const filters = {
      queryKey: webhookDashboardKeys.all,
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [canView, isDenied, isScopeReady, queryClient, tenantScope]);

  const summary = canView && !isDenied && !isUnavailable ? (query.data ?? null) : null;

  const usageByWebhookId = new Map<string, WebhookEndpointUsageItem>();
  if (summary) {
    for (const item of summary.perEndpointUsage) {
      if (item.subscriptionId) usageByWebhookId.set(item.subscriptionId, item);
    }
  }
  const autoDisabledIds = new Set<string>(summary?.autoDisabledIds ?? []);

  return {
    summary,
    usageByWebhookId,
    autoDisabledIds,
    isLoading: canView && query.isLoading,
    isFetching: canView && query.isFetching,
    isUnavailable: canView && isUnavailable,
    isDenied: canView && isDenied,
    error:
      canView && !isUnavailable
        ? deniedForScope
          ? deniedState.error
          : ((query.error as Error | null) ?? null)
        : null,
    refetch: () => {
      if (!canView || !isScopeReady) return;
      if (deniedForScope) setDeniedState(null);
      void query.refetch();
    },
  };
}
