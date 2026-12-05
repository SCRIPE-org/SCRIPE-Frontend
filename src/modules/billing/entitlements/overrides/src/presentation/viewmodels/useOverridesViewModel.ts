/* eslint-disable react-hooks/exhaustive-deps */
/**
 * Feature Overrides ViewModel
 *
 * Manages per-tenant feature overrides: fetching overrides + resolved features,
 * setting overrides, and removing them.
 * Uses repository (not service directly) per clean architecture.
 * Owns pagination state and all logic — View is pure UI.
 */
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { entitlementsContainer } from "@modules/entitlements/di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useSessionAuthorizationSync } from "@core/hooks/use-session-authorization-sync";
import { useI18n } from "@core/providers/i18n-provider";
import { useState, useCallback, useMemo } from "react";
import { parseLocalizedNumber } from "@core/utils/number-parser";

const ITEMS_PER_PAGE = 10;

/**
 * React hook/ViewModel orchestrating state and data flows for overrides view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useOverridesViewModel(tenantId: string) {
  const { overrideRepository } = entitlementsContainer;
  const queryClient = useQueryClient();
  const syncSessionAuthorization = useSessionAuthorizationSync();
  const { success, error: showError } = useEnhancedToast();
  const { t } = useI18n();

  // ─── Pagination & Search state ───────────────────────
  const [resolvedSearch, setResolvedSearch] = useState("");
  const [resolvedPage, setResolvedPage] = useState(1);
  const [overridesPage, setOverridesPage] = useState(1);

  // ─── Dialog state ──────────────────────────────────
  const [editingFeature, setEditingFeature] = useState<{
    featureId: string;
    featureName: string;
    valueType: string;
    currentValue: string;
  } | null>(null);
  const [overrideValue, setOverrideValue] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  // ─── Cost dialog state ──────────────────────────────
  const [costOverrideId, setCostOverrideId] = useState<string | null>(null);
  const [costAmount, setCostAmount] = useState("");
  const [costReason, setCostReason] = useState("");

  // Per-row pending state — keyed by feature id so removing one override
  // never busies/disables the Remove button on the other rows.
  const [pendingRemoveFeatureIds, setPendingRemoveFeatureIds] = useState<Set<string>>(new Set());

  // ─── Query keys ────────────────────────────────────
  const overridesKey = ["entitlements", "overrides", tenantId];
  const resolvedKey = ["entitlements", "resolved", tenantId];

  // ─── Fetch overrides ───────────────────────────────
  const overridesQuery = useQuery({
    queryKey: overridesKey,
    queryFn: () => overrideRepository.getOverrides(tenantId),
    enabled: !!tenantId,
  });

  // ─── Fetch resolved features ──────────────────────
  const resolvedQuery = useQuery({
    queryKey: resolvedKey,
    queryFn: () => overrideRepository.getResolved(tenantId),
    enabled: !!tenantId,
  });

  const overrides = overridesQuery.data ?? [];
  const resolvedFeatures = resolvedQuery.data ?? [];

  // ─── Filtered & Paginated data ─────────────────────
  const filteredResolved = useMemo(() => {
    if (!resolvedSearch) return resolvedFeatures;
    const searchLower = resolvedSearch.toLowerCase();
    return resolvedFeatures.filter(
      (f) =>
        f.key.toLowerCase().includes(searchLower) ||
        f.nameEn.toLowerCase().includes(searchLower) ||
        f.nameAr.toLowerCase().includes(searchLower),
    );
  }, [resolvedFeatures, resolvedSearch]);

  const resolvedTotalPages = Math.max(1, Math.ceil(filteredResolved.length / ITEMS_PER_PAGE));
  const safeResolvedPage = Math.min(resolvedPage, resolvedTotalPages);
  const paginatedResolved = useMemo(
    () =>
      filteredResolved.slice(
        (safeResolvedPage - 1) * ITEMS_PER_PAGE,
        safeResolvedPage * ITEMS_PER_PAGE,
      ),
    [filteredResolved, safeResolvedPage],
  );

  const overridesTotalPages = Math.max(1, Math.ceil(overrides.length / ITEMS_PER_PAGE));
  const safeOverridesPage = Math.min(overridesPage, overridesTotalPages);
  const paginatedOverrides = useMemo(
    () =>
      overrides.slice((safeOverridesPage - 1) * ITEMS_PER_PAGE, safeOverridesPage * ITEMS_PER_PAGE),
    [overrides, safeOverridesPage],
  );

  // ─── Invalidation helper ───────────────────────────
  const invalidate = useCallback(async () => {
    queryClient.invalidateQueries({ queryKey: overridesKey });
    queryClient.invalidateQueries({ queryKey: resolvedKey });
    queryClient.invalidateQueries({ queryKey: ["tenant-subscriptions", tenantId] });
    queryClient.invalidateQueries({ queryKey: ["tenants"] });
    queryClient.invalidateQueries({ queryKey: ["tenant", tenantId] });
    await syncSessionAuthorization(tenantId);
  }, [queryClient, overridesKey, resolvedKey, syncSessionAuthorization, tenantId]);

  // ─── Set override mutation ─────────────────────────
  const setOverrideMutation = useMutation({
    mutationFn: (params: { featureId: string; value: string; reason?: string }) =>
      overrideRepository.setOverride(tenantId, params.featureId, {
        value: params.value,
        reason: params.reason,
      }),
    onSuccess: async () => {
      await invalidate();
      success({
        title: t("entitlements.overrides.overrideSet"),
        description: t("entitlements.overrides.overrideSetDesc"),
      });
      setEditingFeature(null);
      setOverrideValue("");
      setOverrideReason("");
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  // ─── Remove override mutation ──────────────────────
  const removeOverrideMutation = useMutation({
    mutationFn: (featureId: string) => overrideRepository.removeOverride(tenantId, featureId),
    onMutate: (featureId) => {
      setPendingRemoveFeatureIds((prev) => new Set(prev).add(featureId));
    },
    onSuccess: async () => {
      await invalidate();
      success({
        title: t("entitlements.overrides.overrideRemoved"),
        description: t("entitlements.overrides.overrideRemovedDesc"),
      });
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
    onSettled: (_data, _err, featureId) => {
      setPendingRemoveFeatureIds((prev) => {
        const next = new Set(prev);
        next.delete(featureId);
        return next;
      });
    },
  });

  // ─── Set override cost mutation ──────────────────────
  const setCostMutation = useMutation({
    mutationFn: (params: { overrideId: string; amountUsd: number; reason?: string }) =>
      overrideRepository.setOverrideCost(params.overrideId, params.amountUsd, params.reason),
    onSuccess: () => {
      invalidate();
      success({
        title: t("entitlements.overrides.costSet"),
        description: t("entitlements.overrides.costSetDesc"),
      });
      setCostOverrideId(null);
      setCostAmount("");
      setCostReason("");
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  // ─── Remove override cost mutation ───────────────────
  const removeCostMutation = useMutation({
    mutationFn: (overrideId: string) => overrideRepository.removeOverrideCost(overrideId),
    onSuccess: () => {
      invalidate();
      success({
        title: t("entitlements.overrides.costRemoved"),
        description: t("entitlements.overrides.costRemovedDesc"),
      });
    },
    onError: (err: Error) => showError({ title: t("common.error"), description: err.message }),
  });

  // ─── Dialog actions ────────────────────────────────
  const openSetOverride = useCallback(
    (featureId: string, featureName: string, valueType: string, currentValue: string) => {
      setEditingFeature({ featureId, featureName, valueType, currentValue });
      setOverrideValue(currentValue);
      setOverrideReason("");
    },
    [],
  );

  const submitOverride = useCallback(() => {
    if (!editingFeature) return;
    setOverrideMutation.mutate({
      featureId: editingFeature.featureId,
      value: overrideValue,
      reason: overrideReason || undefined,
    });
  }, [editingFeature, overrideValue, overrideReason, setOverrideMutation]);

  // ─── Public interface ──────────────────────────────
  return {
    // Data
    isLoading: overridesQuery.isLoading || resolvedQuery.isLoading,
    error: overridesQuery.error || resolvedQuery.error,

    // Overrides tab
    overrides,
    overridesCount: overrides.length,
    paginatedOverrides,
    overridesPage: safeOverridesPage,
    overridesTotalPages,
    setOverridesPage,

    // Resolved features tab
    resolvedFeatures,
    filteredResolvedCount: filteredResolved.length,
    paginatedResolved,
    resolvedPage: safeResolvedPage,
    resolvedTotalPages,
    setResolvedPage,
    resolvedSearch,
    setResolvedSearch,

    // Set override dialog
    editingFeature,
    overrideValue,
    overrideReason,
    setOverrideValue,
    setOverrideReason,
    openSetOverride,
    closeSetOverride: () => setEditingFeature(null),
    submitOverride,
    isSaving: setOverrideMutation.isPending,

    // Remove override
    removeOverride: removeOverrideMutation.mutate,
    isRemoving: (featureId: string) => pendingRemoveFeatureIds.has(featureId),

    // Cost adjustment
    costOverrideId,
    costAmount,
    costReason,
    setCostAmount,
    setCostReason,
    openCostDialog: (overrideId: string) => {
      setCostOverrideId(overrideId);
      setCostAmount("");
      setCostReason("");
    },
    closeCostDialog: () => setCostOverrideId(null),
    submitCost: () => {
      if (!costOverrideId || !costAmount) return;
      setCostMutation.mutate({
        overrideId: costOverrideId,
        amountUsd: parseLocalizedNumber(costAmount) ?? 0,
        reason: costReason || undefined,
      });
    },
    isSavingCost: setCostMutation.isPending,
    removeCost: removeCostMutation.mutate,
    isRemovingCost: removeCostMutation.isPending,
  };
}
