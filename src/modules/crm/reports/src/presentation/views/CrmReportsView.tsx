"use client";

import { useMemo, useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { ReportExportDialog } from "@core/ui/data-exchange";
import { RefreshCw, Download, Coins } from "lucide-react";
import { cn } from "@core/common/utils";
import { AccessScopeBadge } from "@core/components/authorization/AccessScopeBadge";
import {
  CRM_PERMISSIONS,
  CRM_TAB_ROUTES,
  CrmSectionHeader,
  CrmShell,
  useCrmAccessScope,
  type CrmTabId,
} from "@modules/crm/shared";
import { CrmReportsBreakdownsSection } from "../components/CrmReportsBreakdownsSection";
import { CrmReportsKpiGrid } from "../components/CrmReportsKpiGrid";
import { CrmReportsSkeleton } from "../components/CrmReportsSkeleton";
import { useCrmReportsViewModel } from "../viewmodels/useCrmReportsViewModel";

function resolveRecordScopeLabelKey(scope: string): string {
  switch ((scope || "own").toLowerCase()) {
    case "tenant_all":
      return "role.recordScopeTenantAll";
    case "managed_teams":
      return "role.recordScopeManagedTeams";
    case "team":
      return "role.recordScopeTeam";
    case "direct_reports":
      return "role.recordScopeDirectReports";
    case "reporting_tree":
      return "role.recordScopeReportingTree";
    case "branch":
      return "role.recordScopeBranch";
    case "department":
      return "role.recordScopeDepartment";
    case "operational_unit":
      return "role.recordScopeOperationalUnit";
    case "pipeline_all":
      return "role.recordScopePipelineAll";
    case "unassigned":
      return "role.recordScopeUnassigned";
    default:
      return "role.recordScopeOwn";
  }
}

/**
 * CRM Reports view providing multi-currency analytics, pipeline stage breakdown,
 * win/loss metrics, lead conversion funnel, and canonical PDF/XLSX/CSV reporting exports.
 */
export function CrmReportsView() {
  const router = useRouter();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const canExport = usePermission(CRM_PERMISSIONS.REPORTS_EXPORT);
  const { scopeSummary } = useCrmAccessScope("report");
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);

  const handleTabChange = (tab: CrmTabId) => {
    const route = CRM_TAB_ROUTES[tab];
    if (route) router.push(route);
  };

  const {
    state,
    selectedCurrency,
    setSelectedCurrency,
    activeCurrencyBreakdown,
    convertedBaseBreakdown,
    maxStageVal,
    baseCurrency,
    convertAmount,
    refresh,
  } = useCrmReportsViewModel();

  const report = state.report;
  const pipelineId = report?.pipelineId;
  const effectiveScope = scopeSummary.effectiveScope;
  const scopeProvenanceLabel = scopeSummary.provenanceLabel;
  const activeCurrencyCode = activeCurrencyBreakdown?.currencyCode;

  const scopeLabel = useMemo(() => {
    const baseLabel = t(resolveRecordScopeLabelKey(effectiveScope));
    return scopeProvenanceLabel
      ? `${baseLabel} (${scopeProvenanceLabel})`
      : baseLabel;
  }, [effectiveScope, scopeProvenanceLabel, t]);

  const exportFilters = useMemo(() => {
    const payload: Record<string, unknown> = {};
    if (pipelineId) {
      payload.pipelineId = pipelineId;
    }
    if (selectedCurrency === "CONVERTED") {
      payload.currency = baseCurrency;
    }
    return Object.keys(payload).length > 0 ? payload : undefined;
  }, [baseCurrency, pipelineId, selectedCurrency]);

  const activeFiltersSummary = useMemo(() => {
    if (selectedCurrency === "CONVERTED") {
      return `${t("crm.reports.allConverted")} (${baseCurrency})`;
    }
    const activeCode = activeCurrencyCode || selectedCurrency;
    return `${t("crm.reports.isolatedBucketSummary")} (${activeCode})`;
  }, [activeCurrencyCode, baseCurrency, selectedCurrency, t]);

  return (
    <CrmShell activeTab="reports" onTabChange={handleTabChange}>
      <div className="space-y-5" dir={isRtl ? "rtl" : "ltr"} data-testid="crm-reports-view">
        <CrmSectionHeader
          title={t("crm.reports.title")}
          subtitle={t("crm.reports.subtitle")}
          badge={
            report
              ? `${report.currencyBreakdowns.length} ${
                  report.currencyBreakdowns.length === 1
                    ? t("crm.reports.currencyBucketSingular")
                    : t("crm.reports.currencyBucketPlural")
                } | ${t("crm.reports.basePrefix")}: ${baseCurrency}`
              : t("crm.reports.liveAnalytics")
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {report && report.currencyBreakdowns.length > 0 && (
                <div
                  className="inline-flex flex-wrap items-center rounded-nx-md border border-nx-line bg-nx-raised p-0.5 gap-0.5"
                  data-testid="reports-currency-switcher"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="currency-bucket-btn-CONVERTED"
                    onClick={() => setSelectedCurrency("CONVERTED")}
                    className={cn(
                      "h-7 px-2.5 text-xs font-bold gap-1 rounded-nx-sm",
                      selectedCurrency === "CONVERTED"
                        ? "bg-nx-surface text-nx-accent border border-nx-line"
                        : "text-nx-ink-2 hover:text-nx-ink",
                    )}
                  >
                    <Coins className="size-3" />
                    <span>
                      {t("crm.reports.allConverted")} ({baseCurrency})
                    </span>
                    {convertedBaseBreakdown && (
                      <span className="text-[10px] text-nx-ink-3 font-normal">
                        (
                        {convertedBaseBreakdown.openDealsCount +
                          convertedBaseBreakdown.wonDealsCount +
                          convertedBaseBreakdown.lostDealsCount}
                        )
                      </span>
                    )}
                  </Button>
                  {report.currencyBreakdowns.map((b) => (
                    <Button
                      key={b.currencyCode}
                      type="button"
                      variant="ghost"
                      size="sm"
                      data-testid={`currency-bucket-btn-${b.currencyCode}`}
                      onClick={() => setSelectedCurrency(b.currencyCode)}
                      className={cn(
                        "h-7 px-2.5 text-xs font-bold gap-1 rounded-nx-sm",
                        selectedCurrency === b.currencyCode
                          ? "bg-nx-surface text-nx-accent border border-nx-line"
                          : "text-nx-ink-2 hover:text-nx-ink",
                      )}
                    >
                      <Coins className="size-3" />
                      <span>{b.currencyCode}</span>
                      <span className="text-[10px] text-nx-ink-3 font-normal">
                        ({b.openDealsCount + b.wonDealsCount + b.lostDealsCount})
                      </span>
                    </Button>
                  ))}
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="refresh-reports-btn"
                onClick={refresh}
                className="h-8 gap-1.5 border-nx-line bg-nx-surface text-xs text-nx-ink hover:bg-nx-raised"
              >
                <RefreshCw className="size-3.5 text-nx-ink-2" />
                <span>{t("crm.reports.refresh")}</span>
              </Button>

              {canExport && (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  data-testid="export-reports-btn"
                  onClick={() => setIsExportDialogOpen(true)}
                  className="h-8 gap-1.5 text-xs font-bold"
                >
                  <Download className="size-3.5" />
                  <span>{t("crm.reports.exportReportBtn")}</span>
                </Button>
              )}
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          <AccessScopeBadge
            effectiveScope={scopeSummary.effectiveScope}
            provenanceLabel={scopeSummary.provenanceLabel}
            hasRestrictedPipelines={scopeSummary.hasRestrictedPipelines}
          />
        </div>

        {state.stage === "loading" && <CrmReportsSkeleton />}

        {state.stage === "failed" && (
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/10">
            <AlertTitle>{t("crm.reports.loadFailedTitle")}</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between text-xs">
              <span>{state.error}</span>
              <Button type="button" size="sm" variant="outline" onClick={refresh}>
                {t("crm.reports.retryBtn")}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {state.stage === "success" && report && (
          <>
            <CrmReportsKpiGrid
              report={report}
              activeCurrencyBreakdown={activeCurrencyBreakdown}
              baseCurrency={baseCurrency}
              convertAmount={convertAmount}
            />
            <CrmReportsBreakdownsSection
              report={report}
              activeCurrencyBreakdown={activeCurrencyBreakdown}
              maxStageVal={maxStageVal}
              language={language}
            />
          </>
        )}

        <ReportExportDialog
          open={isExportDialogOpen}
          onOpenChange={setIsExportDialogOpen}
          reportKey="crm.commercial-pipeline"
          title={t("crm.reports.title")}
          description={t("crm.reports.exportDialogDesc")}
          supportedFormats={["pdf", "xlsx", "csv"]}
          scopeBadgeLabel={scopeLabel}
          activeFiltersSummary={activeFiltersSummary}
          filters={exportFilters}
          showIntervalSelect={true}
          filenamePrefix="scripe-crm-commercial-pipeline"
        />
      </div>
    </CrmShell>
  );
}
