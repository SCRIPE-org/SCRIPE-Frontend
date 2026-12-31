/**
 * Tenant-scoped per-key Insights ViewModel.
 *
 * Powers the Detail page's 4 Usage Metrics, 7d/30d/90d Request Volume chart,
 * Recent Activity feed, redacted Audit Timeline, Owner/Creator metadata, and
 * deterministic FLS-aware Security Posture card (plus Edit page's 7d lime bar chart).
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { ApiKeyInsights } from "../../domain/entities/ApiKeyInsights";
import { useIsApiKeyFieldRestricted } from "./useApiKeyRestrictedFields";

export type ApiKeyInsightsDays = 7 | 30 | 90;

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

function isDeniedOrMissing(status: number | undefined): boolean {
  return status === 401 || status === 403 || status === 404;
}

function isNonRetryable(status: number | undefined): boolean {
  return isDeniedOrMissing(status) || status === 501;
}

export const apiKeyInsightsKeys = {
  all: ["apikey-insights"] as const,
  scoped: (keyId: string, days: number, tenantScope: string) =>
    ["apikey-insights", keyId, days, tenantScope] as const,
};

export interface UseApiKeyInsightsResult {
  insights: ApiKeyInsights | null;
  isLoading: boolean;
  isFetching: boolean;
  isUnavailable: boolean;
  isDenied: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useApiKeyInsights(
  keyId: string,
  days: ApiKeyInsightsDays | number = 30,
  enabled = true,
): UseApiKeyInsightsResult {
  const { apiKeyDetailRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const restricted = useIsApiKeyFieldRestricted();
  const clampedDays = Math.min(90, Math.max(1, Number.isFinite(days) ? Math.round(days) : 30));
  const scopeKey = JSON.stringify([tenantScope, epoch, keyId, clampedDays]);
  const liveScopeRef = useRef<{ scopeKey: string; epoch: number } | null>(null);
  const [deniedState, setDeniedState] = useState<{ scopeKey: string; status: number } | null>(null);

  if (deniedState !== null && deniedState.scopeKey !== scopeKey) {
    setDeniedState(null);
  }

  useLayoutEffect(() => {
    liveScopeRef.current = { scopeKey, epoch };
    return () => {
      liveScopeRef.current = null;
    };
  }, [epoch, scopeKey]);

  const deniedForScope = deniedState?.scopeKey === scopeKey;

  const query = useQuery({
    queryKey: apiKeyInsightsKeys.scoped(keyId, clampedDays, tenantScope),
    queryFn: async () => {
      const capturedScope = scopeKey;
      const capturedEpoch = epoch;
      try {
        return await apiKeyDetailRepository.getInsights(keyId, { days: clampedDays });
      } catch (err) {
        const status = getHttpStatus(err);
        if (
          status !== undefined &&
          isDeniedOrMissing(status) &&
          liveScopeRef.current?.scopeKey === capturedScope &&
          !isContextEpochStale(capturedEpoch)
        ) {
          setDeniedState({ scopeKey: capturedScope, status });
        }
        throw err;
      }
    },
    enabled: enabled && isScopeReady && !!keyId && !deniedForScope,
    staleTime: 30_000,
    retry: (failureCount, err) => !isNonRetryable(getHttpStatus(err)) && failureCount < 1,
    refetchOnWindowFocus: false,
  });

  const errorStatus = getHttpStatus(query.error);
  const isUnavailable = errorStatus === 404 || errorStatus === 501;
  const isDenied =
    (deniedForScope && (deniedState.status === 401 || deniedState.status === 403)) ||
    errorStatus === 401 ||
    errorStatus === 403;
  const shouldPurge = !enabled || deniedForScope || isDeniedOrMissing(errorStatus);

  useLayoutEffect(() => {
    if (!shouldPurge || !keyId || !isScopeReady) return;
    const filters = {
      queryKey: ["apikey-insights", keyId],
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [isScopeReady, keyId, queryClient, shouldPurge, tenantScope]);

  const rawInsights =
    enabled && !isDenied && !isUnavailable && !deniedForScope ? (query.data ?? null) : null;

  const hideEmail = restricted("ownerEmail") || restricted("email");
  const hideIp = restricted("ipAddress");
  const insights: ApiKeyInsights | null = rawInsights
    ? {
        ...rawInsights,
        owner: rawInsights.owner
          ? { ...rawInsights.owner, email: hideEmail ? null : rawInsights.owner.email }
          : null,
        creator: rawInsights.creator
          ? { ...rawInsights.creator, email: hideEmail ? null : rawInsights.creator.email }
          : null,
        recentActivity: hideIp
          ? rawInsights.recentActivity.map((item) => ({ ...item, ipAddress: null }))
          : rawInsights.recentActivity,
      }
    : null;

  return {
    insights,
    isLoading: enabled && !deniedForScope && query.isLoading,
    isFetching: enabled && !deniedForScope && query.isFetching,
    isUnavailable: enabled && isUnavailable,
    isDenied: enabled && isDenied,
    error: enabled && !isUnavailable ? ((query.error as Error | null) ?? null) : null,
    refetch: () => {
      if (enabled && isScopeReady && !deniedForScope) void query.refetch();
    },
  };
}
