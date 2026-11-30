"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import {
  ACADEMY_PERMISSIONS,
  downloadBlobFile,
  useAcademyScope,
} from "@modules/academy/shared";
import type { IAcademyAnalyticsRepository } from "../../domain/interfaces/IAcademyAnalyticsRepository";
import type {
  AcademyOperationalMetrics,
  AnalyticsFilterParams,
} from "../../domain/entities/AcademyAnalytics";

const EMPTY_FILTERS: AnalyticsFilterParams = {};

export function useAcademyReportsViewModel(
  repositoryOverride?: IAcademyAnalyticsRepository
) {
  const { t } = useI18n();
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.analyticsRepository;
  const [tenantId, userId] = useAcademyScope();
  const toast = useEnhancedToast();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_OVERVIEW_VIEW);
  const canExportAthletes = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_VIEW);
  const canExportEnrollments = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW);
  const canExportGroups = usePermission(ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW);
  const canExportTrials = usePermission(ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW);

  const scopeKey = canView && tenantId ? `${tenantId}:${userId ?? ""}` : null;

  const [metricsState, setMetricsState] = useState<{
    scopeKey: string;
    data: AcademyOperationalMetrics;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{
    scopeKey: string;
    message: string;
  } | null>(null);

  const [branchFilter, setBranchFilter] = useState<string>("");
  const [programFilter, setProgramFilter] = useState<string>("");
  const [seasonFilter, setSeasonFilter] = useState<string>("");
  const [appliedFiltersState, setAppliedFiltersState] = useState<{
    scopeKey: string;
    filters: AnalyticsFilterParams;
  } | null>(null);
  const requestSequence = useRef(0);

  const metrics =
    metricsState && scopeKey && metricsState.scopeKey === scopeKey
      ? metricsState.data
      : null;
  const error =
    errorState && scopeKey && errorState.scopeKey === scopeKey
      ? errorState.message
      : null;
  const appliedFilters = useMemo(
    () =>
      appliedFiltersState && scopeKey && appliedFiltersState.scopeKey === scopeKey
        ? appliedFiltersState.filters
        : EMPTY_FILTERS,
    [appliedFiltersState, scopeKey]
  );

  const [isExportDialogOpen, setIsExportDialogOpen] = useState<boolean>(false);
  const [selectedDataset, setSelectedDataset] = useState<string>("athletes");

  const datasetPermissions = useMemo(
    () => ({
      athletes: canExportAthletes,
      enrollments: canExportEnrollments,
      groups: canExportGroups,
      trials: canExportTrials,
    }),
    [canExportAthletes, canExportEnrollments, canExportGroups, canExportTrials]
  );

  const loadMetrics = useCallback(
    async (filters: AnalyticsFilterParams) => {
      if (!canView || !tenantId || !scopeKey) {
        setMetricsState(null);
        setAppliedFiltersState(null);
        setErrorState(null);
        setLoading(false);
        return;
      }
      const requestId = ++requestSequence.current;
      const normalizedFilters: AnalyticsFilterParams = {
        branchId: filters.branchId || undefined,
        programId: filters.programId || undefined,
        seasonId: filters.seasonId || undefined,
      };
      setLoading(true);
      setErrorState(null);
      try {
        const data = await repository.getOperationalMetrics(normalizedFilters);
        if (requestId !== requestSequence.current) return;
        setMetricsState({ scopeKey, data });
        setAppliedFiltersState({ scopeKey, filters: normalizedFilters });
      } catch (err) {
        if (requestId !== requestSequence.current) return;
        const msg =
          err instanceof Error ? err.message : "Failed to load operational metrics.";
        setErrorState({ scopeKey, message: msg });
      } finally {
        if (requestId === requestSequence.current) setLoading(false);
      }
    },
    [repository, canView, tenantId, scopeKey]
  );

  const fetchMetrics = useCallback(
    async (filters?: AnalyticsFilterParams) => {
      await loadMetrics(
        filters ?? {
          branchId: branchFilter,
          programId: programFilter,
          seasonId: seasonFilter,
        }
      );
    },
    [loadMetrics, branchFilter, programFilter, seasonFilter]
  );

  const handleDownloadExport = useCallback(
    async (dataset: string) => {
      if (!canView || !tenantId) return;
      const isDatasetAllowed =
        Object.prototype.hasOwnProperty.call(datasetPermissions, dataset) &&
        datasetPermissions[dataset as keyof typeof datasetPermissions];
      if (!isDatasetAllowed) {
        toast.error(t("academy.reports.unauthorized.description"));
        return;
      }
      setExporting(true);
      try {
        const blob = await repository.downloadExport(dataset, {
          branchId: appliedFilters.branchId,
          programId: appliedFilters.programId,
          seasonId: appliedFilters.seasonId,
        });
        const timestamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "_");
        downloadBlobFile(blob, `academy_operational_${dataset}_${timestamp}.csv`);
        toast.success(t("academy.reports.exportDialog.exportSuccess", { dataset }));
        setIsExportDialogOpen(false);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : t("academy.reports.exportDialog.exportFailed");
        toast.error(msg);
      } finally {
        setExporting(false);
      }
    },
    [repository, appliedFilters, canView, tenantId, datasetPermissions, toast, t]
  );

  useEffect(() => {
    if (!canView || !tenantId || !scopeKey) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        return loadMetrics({});
      }
      return undefined;
    });
    return () => {
      cancelled = true;
      requestSequence.current += 1;
    };
  }, [loadMetrics, canView, tenantId, scopeKey]);

  return {
    canView,
    datasetPermissions,
    metrics,
    loading,
    exporting,
    error,
    branchFilter,
    programFilter,
    seasonFilter,
    isExportDialogOpen,
    selectedDataset,
    setBranchFilter,
    setProgramFilter,
    setSeasonFilter,
    setIsExportDialogOpen,
    setSelectedDataset,
    fetchMetrics,
    handleDownloadExport,
  };
}
