"use client";

/**
 * Audit View
 *
 * Professional investigation-oriented platform audit console for SCRIPE Super Admins
 * and tenant compliance officers.
 * Conforms strictly to SCRIPE Monitoring Information Architecture:
 * Monitoring → Audit Log
 */
import { useState } from "react";
import dynamic from "@core/routing/dynamic";
import { useAuditViewModel } from "../viewmodels/useAuditViewModel";
import { useAuditRealtime } from "../viewmodels/useAuditRealtime";
import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { usePermission } from "@core/hooks/use-permission";
import { MONITORING_PERMISSIONS } from "../../../../permission-constants";
import { AuditHeader } from "../components/AuditHeader";
import { AuditKpiSummary } from "../components/AuditKpiSummary";
import { AuditFilterPanel } from "../components/AuditFilterPanel";
import { AuditLogTable } from "../components/AuditLogTable";
import { AuditDetailDrawer } from "../components/AuditDetailDrawer";

// Lazy-load export dialog
const AuditExportDialog = dynamic(
  () => import("../components/AuditExportDialog").then((m) => ({ default: m.AuditExportDialog })),
  { loading: () => null },
);

/**
 * AuditView
 */
export function AuditView() {
  useModuleLocales(() => import("../../../locales"), "audit");

  const vm = useAuditViewModel();
  const realtime = useAuditRealtime();
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);
  const { isPlatform, activeTenantName } = useAdminContext();
  const canExportAudit = usePermission(
    `${MONITORING_PERMISSIONS.AUDIT_EXPORT}|${MONITORING_PERMISSIONS.AUDIT_EXPORT_PDF}`,
  );
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="space-y-5 pb-10">
      {/* 1. Page Header with Breadcrumbs, Context, Real-time Live Badge & Controls */}
      <AuditHeader
        isPlatform={isPlatform}
        activeTenantName={activeTenantName}
        connectionState={realtime.connectionState}
        realtimeEventCount={realtime.realtimeEventCount}
        isRefetching={vm.isRefetching}
        canExport={canExportAudit}
        onRefresh={vm.refetchAll}
        onExport={() => setExportOpen(true)}
      />

      {/* 2. KPI Summary Strip (Total Events, Today's Velocity, Failures, Active Services) */}
      <AuditKpiSummary
        kpis={vm.kpis}
        isLoading={vm.logs.isLoading || vm.hubSummary.isLoading}
        hasActiveFilters={vm.hasActiveFilters}
        activeFilterCount={vm.activeFilterCount}
      />

      {/* 3. Unified Filter + Audit Trail Ledger Card */}
      <section className="overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface text-nx-ink">
        <div className="space-y-3 border-b border-nx-line p-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-nx-ink">
                {t("audit.results.title") || "Audit Event Records"}
              </h2>
              <p className="text-xs text-nx-ink-3">
                {t("audit.results.description") ||
                  "Chronological ledger of security, administrative, and data mutations."}
              </p>
            </div>
            {vm.logs.data && (
              <span className="text-xs font-medium tabular-nums text-nx-ink-3">
                {t("audit.results.totalCount", { count: vm.logs.data.totalCount }) ||
                  `${vm.logs.data.totalCount.toLocaleString(intlLocale)} indexed records`}
              </span>
            )}
          </div>
          <AuditFilterPanel
            filters={vm.filters}
            updateFilter={vm.updateFilter}
            setDatePreset={vm.setDatePreset}
            resetFilters={vm.resetFilters}
            hasActiveFilters={vm.hasActiveFilters}
            activeFilterCount={vm.activeFilterCount}
          />
        </div>

        <div className="[&_[data-scripe-grid-surface]]:rounded-none [&_[data-scripe-grid-surface]]:border-0">
          <AuditLogTable
            data={vm.logs.data}
            isLoading={vm.logs.isLoading}
            error={vm.logs.error}
            onRetry={() => vm.logs.refetch()}
            onRowClick={vm.openDetail}
            onPageChange={vm.setPage}
            pageSize={vm.filters.pageSize}
            onPageSizeChange={vm.setPageSize}
            sortColumn={vm.filters.sortBy}
            sortDirection={vm.filters.sortDirection}
            onSortChange={vm.setSort}
            onRefresh={vm.refetchAll}
          />
        </div>
      </section>

      {/* 5. Deep Investigation Slide-over Drawer */}
      <AuditDetailDrawer
        open={vm.selectedLogId !== null}
        onClose={vm.closeDetail}
        data={vm.detail.data}
        isLoading={vm.detail.isLoading}
        onQuickFilterByUser={vm.quickFilterByUser}
        onQuickFilterByCorrelationId={vm.quickFilterByCorrelationId}
      />

      {/* 6. Export Dialog */}
      {canExportAudit && (
        <AuditExportDialog
          open={exportOpen}
          onClose={() => setExportOpen(false)}
          filters={vm.filters}
        />
      )}
    </div>
  );
}
