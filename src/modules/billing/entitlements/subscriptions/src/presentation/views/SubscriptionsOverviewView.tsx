/**
 * Subscriptions Overview View — Global Dashboard
 *
 * Data-first subscription workspace:
 * - Compact ruled KPI strip with clickable status filters
 * - Collapsible deep analytics section (12 KPIs, 3 charts, upcoming renewals)
 * - Filterable TanStackCrudTable landing comfortably in the initial viewport
 */
"use client";

import { useState } from "react";
import { KpiCompactStrip } from "@core/crud";
import type { StatGridItem } from "@core/ui/stat-card";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { CurrencyDisplayToggle } from "@core/ui/currency-display-toggle";
import { Button } from "@core/ui/button";
import { PageHeader } from "@core/ui/page-header";
import { Skeleton } from "@core/ui/skeleton";
import { ErrorMessage } from "@core/ui/error-message";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import {
  BarChart3,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  DollarSign,
  FileDown,
  Percent,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { useSubscriptionsOverviewViewModel } from "../viewmodels/useSubscriptionsOverviewViewModel";
import { SubscriptionsExportDialog } from "../components/SubscriptionsExportDialog";
import { SubscriptionsKpiGrid } from "../components/SubscriptionsKpiGrid";
import { SubscriptionsDistributionCharts } from "../components/SubscriptionsDistributionCharts";
import { UpcomingRenewalsTimeline } from "../components/UpcomingRenewalsTimeline";
import { SubscriptionsDataTable } from "../components/SubscriptionsDataTable";

interface SubscriptionsOverviewViewProps {
  /** Omit duplicate PageHeader when embedded inside BillingHubView tabs. */
  embedded?: boolean;
}

/**
 * Presentation UI component rendering the subscriptions overview view.
 * Keeps the primary data grid in the initial viewport via a compact ruled KPI strip
 * and a collapsible analytics/charts panel.
 */
export function SubscriptionsOverviewView({ embedded = false }: SubscriptionsOverviewViewProps) {
  useModuleLocales(() => import("../../../../core/locales"), "entitlements-shared");
  const { language } = useI18n();
  const intlLocale = resolveIntlLocale(language);
  const vm = useSubscriptionsOverviewViewModel();
  const [exportOpen, setExportOpen] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  if (vm.isLoading) {
    return <LoadingSkeleton />;
  }

  // A failed fetch must not render the same empty state as "you have zero
  // subscriptions" — gated on the unfiltered list so a stale/cached page
  // or empty search never gets replaced by the error takeover.
  if (vm.error && vm.allSubscriptions.length === 0) {
    return <ErrorMessage message={vm.t("common.error")} onRetry={vm.refetch} fullHeight />;
  }

  const compactKpis: StatGridItem[] = [
    {
      id: "total-mrr",
      label: vm.t("dashboard.kpi.totalMrr"),
      value: vm.formatDisplay(vm.kpis.totalMrr, "USD"),
      icon: DollarSign,
    },
    {
      id: "net-revenue",
      label: vm.t("dashboard.kpi.netRevenue"),
      value: vm.formatDisplay(vm.kpis.netRevenue, "USD"),
      icon: BarChart3,
    },
    {
      id: "active-count",
      label: vm.t("entSubscriptions.activeCount"),
      value: vm.kpis.activeCount.toLocaleString(intlLocale),
      icon: CreditCard,
      active: vm.statusFilter === "Active",
      onClick: () =>
        vm.setStatusFilter(vm.statusFilter === "Active" ? "all" : "Active"),
    },
    {
      id: "trial-count",
      label: vm.t("entSubscriptions.trialCount"),
      value: vm.kpis.trialCount.toLocaleString(intlLocale),
      icon: Clock,
      active: vm.statusFilter === "Trialing",
      onClick: () =>
        vm.setStatusFilter(vm.statusFilter === "Trialing" ? "all" : "Trialing"),
    },
    {
      id: "churn-rate",
      label: vm.t("dashboard.kpi.churnRate"),
      value: `${vm.kpis.churnRate.toLocaleString(intlLocale)}%`,
      icon: Percent,
    },
    {
      id: "upcoming-renewals",
      label: vm.t("dashboard.kpi.renewals"),
      value: vm.kpis.renewalCount.toLocaleString(intlLocale),
      icon: CalendarClock,
    },
  ];

  const actionControls = (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={showAnalytics}
        onClick={() => setShowAnalytics((prev) => !prev)}
        className="gap-1.5 border-nx-line"
      >
        <BarChart3 className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
        <span>
          {showAnalytics
            ? vm.t("entSubscriptions.hideAnalytics")
            : vm.t("entSubscriptions.showAnalytics")}
        </span>
        {showAnalytics ? (
          <ChevronUp className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
        )}
      </Button>
      <CurrencyDisplayToggle />
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setExportOpen(true)}
        className="gap-1.5"
      >
        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
        {vm.t("entSubscriptions.export.button")}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => vm.refetch()}
        className="gap-1.5"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        {vm.t("common.refresh")}
      </Button>
    </>
  );

  return (
    <div className="space-y-3">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-nx-ink-2">
            {vm.t("entSubscriptions.overviewDesc")}
          </p>
          <div className="flex flex-wrap items-center gap-2 ms-auto">{actionControls}</div>
        </div>
      ) : (
        <PageHeader
          compact
          className="mb-0"
          icon={Receipt}
          title={vm.t("entSubscriptions.overviewTitle")}
          description={vm.t("entSubscriptions.overviewDesc")}
          actions={actionControls}
        />
      )}

      {/* Compact Ruled KPI Strip — single ~52px slab so table Row 1 stays above the fold */}
      <KpiCompactStrip items={compactKpis} />

      {/* Collapsible Full Analytics & Renewals Breakdown */}
      {showAnalytics && (
        <section
          aria-label={vm.t("entSubscriptions.analyticsBreakdown")}
          className="space-y-4 rounded-nx-lg border border-nx-line bg-nx-raised p-4"
        >
          <SubscriptionsKpiGrid
            kpis={vm.kpis}
            statusFilter={vm.statusFilter}
            setStatusFilter={vm.setStatusFilter}
            formatDisplay={vm.formatDisplay}
            t={vm.t}
          />
          <SubscriptionsDistributionCharts
            statusDistribution={vm.statusDistribution}
            typeDistribution={vm.typeDistribution}
            revenueByEdition={vm.revenueByEdition}
            totalCount={vm.kpis.totalCount}
            formatDisplay={vm.formatDisplay}
            t={vm.t}
          />
          <UpcomingRenewalsTimeline
            renewals={vm.upcomingRenewals}
            formatDisplay={vm.formatDisplay}
            t={vm.t}
          />
        </section>
      )}

      {/* Filterable Subscriptions Data Table */}
      <SubscriptionsDataTable
        subscriptions={vm.subscriptions}
        search={vm.search}
        setSearch={vm.setSearch}
        statusFilter={vm.statusFilter}
        setStatusFilter={vm.setStatusFilter}
        typeFilter={vm.typeFilter}
        setTypeFilter={vm.setTypeFilter}
        sortColumn={vm.sortBy}
        sortDirection={vm.sortDirection}
        onSortChange={vm.handleSortChange}
        onRefresh={() => vm.refetch()}
        totalCount={vm.kpis.totalCount}
        totalPromoDiscount={vm.kpis.totalPromoDiscount}
        totalMrr={vm.kpis.totalMrr}
        formatDisplay={vm.formatDisplay}
        t={vm.t}
      />

      {/* Export Dialog */}
      <SubscriptionsExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        statusFilter={vm.statusFilter}
        typeFilter={vm.typeFilter}
        totalCount={vm.kpis.totalCount}
      />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton shape="title" className="h-6 w-56" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-32 rounded-nx-control" />
          <Skeleton className="h-8 w-24 rounded-nx-control" />
        </div>
      </div>
      <Skeleton className="h-14 w-full rounded-nx-md" />
      <Skeleton className="h-96 w-full rounded-nx-lg" />
    </div>
  );
}
