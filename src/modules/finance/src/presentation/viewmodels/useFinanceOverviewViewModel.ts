"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getFinanceContainer } from "../../../di";
import { FINANCE_PERMISSIONS } from "../../../permission-constants";
import type { FinanceAnalyticsFilter } from "../../domain/entities/Finance";
import { useFinanceScopeOptions } from "../hooks/useFinanceScopeOptions";
import { financeKeys } from "../utils/financeKeys";

/** Quick date filter window supported on `/finance`. */
export type FinanceOverviewRange = "today" | "days7" | "days30" | "thisMonth";

function resolveUtcRange(range: FinanceOverviewRange): {
  dateFromUtc: string;
  dateToUtc: string;
  interval: "hour" | "day";
} {
  const now = new Date();
  const dateToUtc = now.toISOString();
  if (range === "today") {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0),
    );
    return { dateFromUtc: start.toISOString(), dateToUtc, interval: "hour" };
  }
  const days = range === "days7" ? 7 : range === "days30" ? 30 : 0;
  if (days > 0) {
    return {
      dateFromUtc: new Date(now.getTime() - days * 86_400_000).toISOString(),
      dateToUtc,
      interval: "day",
    };
  }
  return {
    dateFromUtc: new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0),
    ).toISOString(),
    dateToUtc,
    interval: "day",
  };
}

/**
 * ViewModel for sovereign `/finance` Overview.
 * Aggregates summary KPIs, trends, payment methods, and recent activity filtered by
 * Branch/Site/Department and scoped by active tenant ID (`useFinanceTenantScope()`). Works with zero Venue calls
 * when `Venue.Enabled` is false.
 */
export function useFinanceOverviewViewModel() {
  const { financeRepository } = getFinanceContainer();
  const canViewReceivables = usePermission(FINANCE_PERMISSIONS.RECEIVABLES_VIEW);
  const canViewPayments = usePermission(FINANCE_PERMISSIONS.PAYMENTS_VIEW);
  const canViewBoth = canViewReceivables && canViewPayments;

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const [dateRange, setDateRange] = useState<FinanceOverviewRange>("thisMonth");
  const [branchId, setBranchId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const scopeOptions = useFinanceScopeOptions(branchId);
  const tenantScope = scopeOptions.tenantScope;

  const { dateFromUtc, dateToUtc, interval } = useMemo(
    () => resolveUtcRange(dateRange),
    [dateRange],
  );

  const analyticsFilter = useMemo<FinanceAnalyticsFilter>(
    () => ({
      dateFromUtc,
      dateToUtc,
      interval,
      branchId: branchId || undefined,
      siteId: siteId || undefined,
      departmentId: departmentId || undefined,
    }),
    [branchId, dateFromUtc, dateToUtc, departmentId, interval, siteId],
  );

  const listFilter = useMemo(
    () => ({
      page: 1,
      pageSize: 6,
      branchId: branchId || undefined,
      siteId: siteId || undefined,
      departmentId: departmentId || undefined,
    }),
    [branchId, departmentId, siteId],
  );

  const summaryQuery = useQuery({
    queryKey: financeKeys.summary(tenantScope ?? "none", analyticsFilter),
    queryFn: () => financeRepository.getSummary(analyticsFilter),
    enabled: Boolean(tenantScope) && canViewBoth,
  });

  const trendQuery = useQuery({
    queryKey: financeKeys.trend(tenantScope ?? "none", analyticsFilter),
    queryFn: () => financeRepository.getTrend(analyticsFilter),
    enabled: Boolean(tenantScope) && canViewBoth,
  });

  const methodsQuery = useQuery({
    queryKey: financeKeys.paymentMethods(tenantScope ?? "none", analyticsFilter),
    queryFn: () => financeRepository.getPaymentMethods(analyticsFilter),
    enabled: Boolean(tenantScope) && canViewBoth,
  });

  const resourceQuery = useQuery({
    queryKey: financeKeys.byResource(tenantScope ?? "none", analyticsFilter),
    queryFn: () => financeRepository.getByResource(analyticsFilter),
    enabled: Boolean(tenantScope) && canViewBoth && venueEnabled,
  });

  const invoicesQuery = useQuery({
    queryKey: financeKeys.invoices(tenantScope ?? "none", listFilter),
    queryFn: () => financeRepository.getInvoices(listFilter),
    enabled: Boolean(tenantScope) && canViewReceivables,
  });

  const paymentsQuery = useQuery({
    queryKey: financeKeys.payments(tenantScope ?? "none", listFilter),
    queryFn: () => financeRepository.getPayments(listFilter),
    enabled: Boolean(tenantScope) && canViewPayments,
  });

  const summaryItems = summaryQuery.data?.items;
  const primarySummary = summaryQuery.data?.primary ?? summaryItems?.[0] ?? null;
  const { refetch: refetchSummary } = summaryQuery;
  const { refetch: refetchTrend } = trendQuery;
  const { refetch: refetchMethods } = methodsQuery;
  const { refetch: refetchResource } = resourceQuery;
  const { refetch: refetchInvoices } = invoicesQuery;
  const { refetch: refetchPayments } = paymentsQuery;

  const handleBranchChange = useCallback((nextBranch: string) => {
    setBranchId(nextBranch);
    setDepartmentId("");
  }, []);

  const resetScope = useCallback(() => {
    setBranchId("");
    setSiteId("");
    setDepartmentId("");
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([
      canViewBoth ? refetchSummary() : Promise.resolve(),
      canViewBoth ? refetchTrend() : Promise.resolve(),
      canViewBoth ? refetchMethods() : Promise.resolve(),
      canViewBoth && venueEnabled ? refetchResource() : Promise.resolve(),
      canViewReceivables ? refetchInvoices() : Promise.resolve(),
      canViewPayments ? refetchPayments() : Promise.resolve(),
    ]);
  }, [
    canViewBoth,
    canViewPayments,
    canViewReceivables,
    refetchInvoices,
    refetchMethods,
    refetchPayments,
    refetchResource,
    refetchSummary,
    refetchTrend,
    venueEnabled,
  ]);

  const loading =
    (canViewBoth && (summaryQuery.isLoading || trendQuery.isLoading || methodsQuery.isLoading)) ||
    (canViewReceivables && invoicesQuery.isLoading) ||
    (canViewPayments && paymentsQuery.isLoading);

  const error =
    summaryQuery.error ??
    trendQuery.error ??
    methodsQuery.error ??
    invoicesQuery.error ??
    paymentsQuery.error ??
    null;

  return {
    canViewReceivables,
    canViewPayments,
    canViewBoth,
    venueEnabled,
    scopeOptions,
    dateRange,
    setDateRange,
    branchId,
    setBranchId: handleBranchChange,
    siteId,
    setSiteId,
    departmentId,
    setDepartmentId,
    resetScope,
    loading,
    error,
    refresh,
    summary: primarySummary,
    trendBuckets: trendQuery.data ?? [],
    paymentMethods: methodsQuery.data ?? [],
    resourcePerformance: resourceQuery.data ?? [],
    recentInvoices: invoicesQuery.data?.items ?? [],
    recentPayments: paymentsQuery.data?.items ?? [],
  };
}
