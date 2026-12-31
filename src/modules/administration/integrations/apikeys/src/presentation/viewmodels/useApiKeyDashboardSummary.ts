/**
 * Tenant-scoped API Key Dashboard Summary ViewModel.
 *
 * Powers the 5 KPI cards (with inline ECharts sparkline), Near-Limits filter pill,
 * Usage (30d) table bars, and the Bottom 3-Card Intelligence Deck.
 * Degrades gracefully when the backend endpoint returns 404/501 during staged rollout
 * and purges cached summary entries immediately when view access is revoked.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { ApiKeyEnvironment } from "../../domain/entities/ApiKeyMetadata";
import type {
  ApiKeyDashboardSummary,
  ApiKeyPeriodUsageItem,
} from "../../domain/entities/ApiKeyInsights";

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

function isDeniedStatus(status: number | undefined): boolean {
  return status === 401 || status === 403;
}

function isNonRetryableStatus(status: number | undefined): boolean {
  return isDeniedStatus(status) || status === 404 || status === 501;
}

export const apiKeyDashboardKeys = {
  all: ["apikeys", "dashboard-summary"] as const,
  scoped: (tenantScope: string, days: number, environment?: ApiKeyEnvironment) =>
    ["apikeys", "dashboard-summary", days, environment ?? "all", tenantScope] as const,
};

export interface UseApiKeyDashboardSummaryResult {
  summary: ApiKeyDashboardSummary | null;
  usageByKeyId: ReadonlyMap<string, ApiKeyPeriodUsageItem>;
  nearLimitKeyIds: ReadonlySet<string>;
  isLoading: boolean;
  isFetching: boolean;
  isUnavailable: boolean;
  isDenied: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useApiKeyDashboardSummary(
  days = 30,
  environment?: ApiKeyEnvironment,
  canView = true,
): UseApiKeyDashboardSummaryResult {
  const { apiKeyRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const clampedDays = Math.min(90, Math.max(1, Number.isFinite(days) ? Math.round(days) : 30));
  const scopeKey = JSON.stringify([tenantScope, epoch, clampedDays, environment ?? "all"]);
  const liveScopeRef = useRef<{ scopeKey: string; epoch: number } | null>(null);
  const [deniedScope, setDeniedScope] = useState<string | null>(null);

  if (deniedScope !== null && deniedScope !== scopeKey) {
    setDeniedScope(null);
  }

  useLayoutEffect(() => {
    liveScopeRef.current = { scopeKey, epoch };
    return () => {
      liveScopeRef.current = null;
    };
  }, [epoch, scopeKey]);

  const deniedForScope = deniedScope === scopeKey;

  const query = useQuery({
    queryKey: apiKeyDashboardKeys.scoped(tenantScope, clampedDays, environment),
    queryFn: async () => {
      const capturedScope = scopeKey;
      const capturedEpoch = epoch;
      try {
        return await apiKeyRepository.getDashboardSummary({
          days: clampedDays,
          environment,
        });
      } catch (err) {
        const status = getHttpStatus(err);
        if (
          isDeniedStatus(status) &&
          liveScopeRef.current?.scopeKey === capturedScope &&
          !isContextEpochStale(capturedEpoch)
        ) {
          setDeniedScope(capturedScope);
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
  const isDenied = deniedForScope || isDeniedStatus(status);
  const isUnavailable = status === 404 || status === 501;

  useLayoutEffect(() => {
    if ((canView && !isDenied) || !isScopeReady) return;
    const filters = {
      queryKey: apiKeyDashboardKeys.all,
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [canView, isDenied, isScopeReady, queryClient, tenantScope]);

  const summary = canView && !isDenied && !isUnavailable ? (query.data ?? null) : null;

  const usageByKeyId = new Map<string, ApiKeyPeriodUsageItem>();
  if (summary) {
    for (const item of summary.perKeyUsage) {
      if (item.keyId) usageByKeyId.set(item.keyId, item);
    }
  }
  const nearLimitKeyIds = new Set<string>(summary?.nearLimitKeyIds ?? []);

  return {
    summary,
    usageByKeyId,
    nearLimitKeyIds,
    isLoading: canView && !deniedForScope && query.isLoading,
    isFetching: canView && !deniedForScope && query.isFetching,
    isUnavailable: canView && isUnavailable,
    isDenied: canView && isDenied,
    error: canView && !isUnavailable ? ((query.error as Error | null) ?? null) : null,
    refetch: () => {
      if (canView && isScopeReady && !deniedForScope) void query.refetch();
    },
  };
}
