/* eslint-disable unused-imports/no-unused-vars */
"use client";
/**
 * useAnalyticsViewModel — Main viewmodel hook for the Revenue Analytics dashboard.
 *
 * Provides TanStack Query-based data fetching for all analytics tabs:
 * Overview, MRR Movement, Cohort, LTV, Forecast, and Health Scores.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { useState, useCallback } from "react";
import { downloadBlobFile } from "@core/common/file-download";
import { entitlementsContainer } from "@modules/entitlements/di";
import type { UpdateReportPreferenceRequest } from "../../domain/entities/AnalyticsEntities";

const QUERY_KEYS = {
  overview: (months: number) => ["analytics", "overview", months],
  mrrMovement: (months: number) => ["analytics", "mrr-movement", months],
  cohort: (months: number) => ["analytics", "cohort", months],
  ltv: () => ["analytics", "ltv"],
  forecast: (months: number) => ["analytics", "forecast", months],
  healthScores: (page: number, pageSize: number, sortBy?: string, sortDirection?: string) => [
    "analytics",
    "health-scores",
    page,
    pageSize,
    sortBy ?? "",
    sortDirection ?? "desc",
  ],
  reportPreferences: () => ["analytics", "report-preferences"],
};

/**
 * Exported type defining parameters and fields for analytics tab configurations.
 */
export type AnalyticsTab =
  | "overview"
  | "revenue"
  | "retention"
  | "ltv"
  | "forecast"
  | "health"
  | "reports";

/**
 * React hook/ViewModel orchestrating state and data flows for analytics view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useAnalyticsViewModel() {
  const { analyticsRepository } = entitlementsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  // ── Tab & filter state ──
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [months, setMonths] = useState(12);
  const [forecastMonths, setForecastMonths] = useState(6);
  const [healthPage, setHealthPage] = useState(1);
  const [healthPageSize, setHealthPageSize] = useState(20);
  const [healthSortBy, setHealthSortBy] = useState<string | undefined>(undefined);
  const [healthSortDirection, setHealthSortDirection] = useState<"asc" | "desc">("desc");

  // ── Overview ──
  const overviewQuery = useQuery({
    queryKey: [...QUERY_KEYS.overview(months), tenantScope],
    queryFn: () => analyticsRepository.getOverview(months),
    enabled: isScopeReady && activeTab === "overview",
    staleTime: 5 * 60 * 1000, // 5 min
  });

  // ── MRR Movement ──
  const mrrQuery = useQuery({
    queryKey: [...QUERY_KEYS.mrrMovement(months), tenantScope],
    queryFn: () => analyticsRepository.getMrrMovement(months),
    enabled: isScopeReady && activeTab === "revenue",
    staleTime: 5 * 60 * 1000,
  });

  // ── Cohort Analysis ──
  const cohortQuery = useQuery({
    queryKey: [...QUERY_KEYS.cohort(months), tenantScope],
    queryFn: () => analyticsRepository.getCohortAnalysis(months),
    enabled: isScopeReady && activeTab === "retention",
    staleTime: 10 * 60 * 1000, // 10 min — heavy computation
  });

  // ── LTV by Edition ──
  const ltvQuery = useQuery({
    queryKey: [...QUERY_KEYS.ltv(), tenantScope],
    queryFn: () => analyticsRepository.getLtvByEdition(),
    enabled: isScopeReady && activeTab === "ltv",
    staleTime: 10 * 60 * 1000,
  });

  // ── Revenue Forecast ──
  const forecastQuery = useQuery({
    queryKey: [...QUERY_KEYS.forecast(forecastMonths), tenantScope],
    queryFn: () => analyticsRepository.getForecast(forecastMonths),
    enabled: isScopeReady && activeTab === "forecast",
    staleTime: 15 * 60 * 1000, // 15 min — expensive
  });

  // ── Health Scores ──
  const healthQuery = useQuery({
    queryKey: [
      ...QUERY_KEYS.healthScores(healthPage, healthPageSize, healthSortBy, healthSortDirection),
      tenantScope,
    ],
    queryFn: () =>
      analyticsRepository.getHealthScores(
        healthPage,
        healthPageSize,
        healthSortBy,
        healthSortBy ? healthSortDirection === "desc" : undefined,
      ),
    enabled: isScopeReady && activeTab === "health",
    staleTime: 5 * 60 * 1000,
  });

  // ── Report Preferences ──
  const preferencesQuery = useQuery({
    queryKey: [...QUERY_KEYS.reportPreferences(), tenantScope],
    queryFn: () => analyticsRepository.getReportPreferences(),
    enabled: isScopeReady,
    staleTime: 30 * 60 * 1000, // 30 min — rarely changes
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: (data: UpdateReportPreferenceRequest) =>
      analyticsRepository.updateReportPreferences(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["analytics", "report-preferences"] });
    },
  });

  // ── Export ──
  const exportMutation = useMutation({
    mutationFn: (format: string) =>
      analyticsRepository.exportAnalytics({
        format,
        includeMrrMovement: true,
        includeCohort: true,
        includeHealth: true,
        includeForecast: true,
      }),
    onSuccess: (blob, format) => {
      downloadBlobFile(
        blob,
        `analytics-export.${format === "xlsx" ? "xlsx" : format === "pdf" ? "pdf" : "csv"}`,
      );
    },
  });

  const generateReportMutation = useMutation({
    mutationFn: () => analyticsRepository.generateReport({ currency: "USD" }),
    onSuccess: (blob) => {
      downloadBlobFile(blob, `analytics-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    },
  });

  // ── Handlers ──
  const handleTabChange = useCallback((tab: AnalyticsTab) => {
    setActiveTab(tab);
  }, []);

  const handleMonthsChange = useCallback((m: number) => {
    setMonths(m);
  }, []);

  const handleForecastMonthsChange = useCallback((m: number) => {
    setForecastMonths(m);
  }, []);

  const handleHealthPageChange = useCallback((page: number) => {
    setHealthPage(page);
  }, []);

  const handleHealthSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setHealthSortBy(column);
    setHealthSortDirection(direction);
    setHealthPage(1);
  }, []);

  const handleExport = useCallback(
    async (format: string) => {
      await exportMutation.mutateAsync(format);
    },
    [exportMutation],
  );

  const handleGenerateReport = useCallback(async () => {
    await generateReportMutation.mutateAsync();
  }, [generateReportMutation]);

  return {
    // State
    activeTab,
    months,
    forecastMonths,
    healthPage,
    healthPageSize,
    healthSortBy,
    healthSortDirection,

    // Queries
    overview: overviewQuery.data,
    overviewLoading: overviewQuery.isLoading,
    overviewError: overviewQuery.error,
    overviewRefetch: overviewQuery.refetch,
    mrrMovement: mrrQuery.data,
    mrrLoading: mrrQuery.isLoading,
    mrrError: mrrQuery.error,
    mrrRefetch: mrrQuery.refetch,
    cohort: cohortQuery.data,
    cohortLoading: cohortQuery.isLoading,
    cohortError: cohortQuery.error,
    cohortRefetch: cohortQuery.refetch,
    ltv: ltvQuery.data,
    ltvLoading: ltvQuery.isLoading,
    ltvError: ltvQuery.error,
    ltvRefetch: ltvQuery.refetch,
    forecast: forecastQuery.data,
    forecastLoading: forecastQuery.isLoading,
    forecastError: forecastQuery.error,
    forecastRefetch: forecastQuery.refetch,
    health: healthQuery.data,
    healthLoading: healthQuery.isLoading,
    healthError: healthQuery.error,
    healthRefetch: healthQuery.refetch,
    reportPreferences: preferencesQuery.data,
    reportPreferencesLoading: preferencesQuery.isLoading,
    reportPreferencesError: preferencesQuery.error,
    reportPreferencesRefetch: preferencesQuery.refetch,

    // Mutations
    updatePreferences: updatePreferencesMutation.mutateAsync,
    isUpdatingPreferences: updatePreferencesMutation.isPending,
    handleExport,
    isExporting: exportMutation.isPending,
    handleGenerateReport,
    isGeneratingReport: generateReportMutation.isPending,

    // Handlers
    handleTabChange,
    handleMonthsChange,
    handleForecastMonthsChange,
    handleHealthPageChange,
    handleHealthSortChange,
  };
}
