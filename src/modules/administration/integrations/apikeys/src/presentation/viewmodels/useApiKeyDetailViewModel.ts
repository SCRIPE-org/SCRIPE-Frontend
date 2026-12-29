"use client";

import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import { usePermissionCatalog } from "@core/hooks/use-permission-catalog";
import type { UpdateApiKeyDetailRequest } from "../../domain/entities/ApiKeyDetail";
import type { ChartParams, ActivityParams } from "../../domain/interfaces/IApiKeyDetailService";
import { usePermission } from "@core/hooks/use-permission";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { useApiKeyIssuance } from "./useApiKeyIssuance";

/**
 * Documentation for module export
 */
export function useApiKeyDetailViewModel(keyId: string) {
  const qc = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();
  const repo = integrationsContainer.apiKeyDetailRepository;
  const apiKeyRepo = integrationsContainer.apiKeyRepository;

  const { data: permissions = [], isLoading: isPermissionsLoading } = usePermissionCatalog();

  // --- Detail Query ---
  const detailQuery = useQuery({
    queryKey: ["apikey-detail", keyId, tenantScope],
    queryFn: () => repo.getById(keyId),
    enabled: isScopeReady && !!keyId,
    staleTime: 30_000,
  });

  // --- Stats Query (auto-refresh every 30s) ---
  const statsQuery = useQuery({
    queryKey: ["apikey-stats", keyId, tenantScope],
    queryFn: () => repo.getStats(keyId),
    enabled: isScopeReady && !!keyId,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });

  // --- Chart Data ---
  const [chartParams, setChartParams] = useState<ChartParams>(() => ({
    granularity: "hourly",
    startDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date().toISOString(),
  }));

  const chartQuery = useQuery({
    queryKey: ["apikey-chart", keyId, chartParams, tenantScope],
    queryFn: () => repo.getChartData(keyId, chartParams),
    enabled: isScopeReady && !!keyId,
    staleTime: 60_000,
  });

  // --- Activity Log ---
  const [activityParams, setActivityParams] = useState<ActivityParams>({
    page: 1,
    pageSize: 50,
  });

  const activityQuery = useQuery({
    queryKey: ["apikey-activity", keyId, activityParams, tenantScope],
    queryFn: () => repo.getActivity(keyId, activityParams),
    enabled: isScopeReady && !!keyId,
    staleTime: 30_000,
  });

  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_UPDATE);
  const rotation = useApiKeyIssuance(
    canUpdate && !!keyId && !detailQuery.isError && detailQuery.data?.status === "active",
    keyId,
    detailQuery.data?.expiresAt,
  );

  // --- Mutations ---
  const updateMutation = useMutation({
    mutationFn: (request: UpdateApiKeyDetailRequest) => repo.update(keyId, request),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["apikey-detail", keyId] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: () => apiKeyRepo.revoke(keyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["apikey-detail", keyId] });
      qc.invalidateQueries({ queryKey: ["apikeys"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => repo.deletePermanently(keyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["apikeys"] });
    },
  });

  const handleChartRangeChange = useCallback((preset: "24h" | "7d" | "30d") => {
    const now = new Date();
    const map = { "24h": 1, "7d": 7, "30d": 30 };
    const days = map[preset];
    setChartParams((prev) => ({
      ...prev,
      granularity: preset === "24h" ? "hourly" : "daily",
      startDate: new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString(),
      endDate: now.toISOString(),
    }));
  }, []);

  const handleActivityPageChange = useCallback((page: number) => {
    setActivityParams((prev) => ({ ...prev, page }));
  }, []);

  const handleActivityFilterChange = useCallback((filters: Partial<ActivityParams>) => {
    setActivityParams((prev) => ({ ...prev, ...filters, page: 1 }));
  }, []);

  const handleActivitySortChange = useCallback((sortBy: string, sortDesc: boolean) => {
    setActivityParams((prev) => ({ ...prev, sortBy, sortDesc, page: 1 }));
  }, []);

  return {
    // Data
    detail: detailQuery.data,
    stats: statsQuery.data,
    chartData: chartQuery.data ?? [],
    activity: activityQuery.data,
    rotatedKey: rotation.secret,
    canUpdate,
    // Loading states
    isDetailLoading: detailQuery.isLoading,
    isStatsLoading: statsQuery.isLoading,
    isChartLoading: chartQuery.isLoading,
    isActivityLoading: activityQuery.isLoading,
    // Errors
    detailError: detailQuery.error,
    // Mutations
    update: updateMutation.mutate,
    isUpdating: updateMutation.isPending,
    rotate: () => rotation.issue(() => repo.rotate(keyId)),
    isRotating: rotation.pending,
    rotationUnconfirmed: rotation.unconfirmed,
    acknowledgeRotation: rotation.acknowledge,
    revoke: () => revokeMutation.mutate(),
    revokeKey: revokeMutation.mutateAsync,
    isRevoking: revokeMutation.isPending,
    deleteKey: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    permissions,
    isPermissionsLoading,
    refetchActivity: () => qc.invalidateQueries({ queryKey: ["apikey-activity", keyId] }),
    // Params/Controls
    chartParams,
    setChartParams,
    activityParams,
    handleChartRangeChange,
    handleActivityPageChange,
    handleActivityFilterChange,
    handleActivitySortChange,
    // Clear rotated key after dialog is closed
    clearRotatedKey: rotation.clear,
  };
}
