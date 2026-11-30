"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, BarChart2, Download, RefreshCw, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { AcademyWorkspaceGate } from "@modules/academy/shared";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { PageHeader } from "@core/ui/page-header";
import { AnalyticsKpiCards } from "../components/AnalyticsKpiCards";
import { ExportDialog } from "../components/ExportDialog";
import { GroupCapacityTable } from "../components/GroupCapacityTable";
import { ReceivablesSnapshotCard } from "../components/ReceivablesSnapshotCard";
import { SessionMetricsCard } from "../components/SessionMetricsCard";
import { TrialFunnelCard } from "../components/TrialFunnelCard";
import { useAcademyReportsViewModel } from "../viewmodels/useAcademyReportsViewModel";

export function AcademyReportsView() {
  const { t, language, direction } = useI18n();
  const vm = useAcademyReportsViewModel();
  const isAr = language === "ar";

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate routePattern="/academy/reports">
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academy.reports.unauthorized.title")}</AlertTitle>
            <AlertDescription className="text-xs">
              {t("academy.reports.unauthorized.description")}
            </AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  const resetFilters = () => {
    vm.setBranchFilter("");
    vm.setProgramFilter("");
    vm.setSeasonFilter("");
    void vm.fetchMetrics({ branchId: "", programId: "", seasonId: "" });
  };

  const asOf = vm.metrics?.metadata.asOfUtc
    ? new Date(vm.metrics.metadata.asOfUtc).toLocaleString(language)
    : null;

  return (
    <AcademyWorkspaceGate routePattern="/academy/reports">
      <div
        dir={direction}
        className="mx-auto max-w-[1600px] space-y-6 p-4 text-nx-ink sm:p-6"
      >
        <PageHeader
          title={t("academy.reports.title")}
          description={t("academy.reports.subtitle")}
          icon={BarChart2}
          eyebrow={
            <div className="flex items-center gap-2 text-xs text-nx-ink-3">
              <Link href="/academy" className="text-nx-ink-2 hover:underline">
                {t("academy.reports.breadcrumbs.academy")}
              </Link>
              <span>/</span>
              <span>{t("academy.reports.breadcrumbs.current")}</span>
            </div>
          }
          actions={
            <Button
              type="button"
              onClick={() => vm.setIsExportDialogOpen(true)}
              disabled={!vm.metrics || vm.exporting}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t("academy.reports.exportData")}</span>
            </Button>
          }
        />

        <Card className="border-nx-line bg-nx-surface p-4">
          <CardContent className="space-y-3 p-0">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <p className="text-xs leading-relaxed text-nx-ink-2">
                {t("academy.reports.sourceNotice")}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void vm.fetchMetrics()}
                disabled={vm.loading}
                className="shrink-0 gap-1.5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${vm.loading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{t("academy.reports.refresh")}</span>
              </Button>
            </div>
            {asOf && (
              <p className="font-mono text-xs text-nx-ink-3 tabular-nums">
                {t("academy.reports.asOf")}: {asOf}
                {vm.metrics?.metadata.scopedBranchIds.length
                  ? ` · ${t("academy.reports.scope.scopedBranches", {
                      count: vm.metrics.metadata.scopedBranchIds.length,
                    })}`
                  : ""}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-nx-line bg-nx-surface p-4">
          <CardContent className="space-y-3 p-0">
            <h2 className="text-sm font-bold text-nx-ink">
              {t("academy.reports.scope.title")}
            </h2>
            <p className="text-xs text-nx-ink-3">
              {t("academy.reports.scope.description")}
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Input
                value={vm.branchFilter}
                onChange={(event) => vm.setBranchFilter(event.target.value)}
                placeholder={t("academy.reports.filters.filterByBranch")}
                aria-label={t("academy.reports.filters.filterByBranch")}
              />
              <Input
                value={vm.programFilter}
                onChange={(event) => vm.setProgramFilter(event.target.value)}
                placeholder={t("academy.reports.filters.filterByProgram")}
                aria-label={t("academy.reports.filters.filterByProgram")}
              />
              <Input
                value={vm.seasonFilter}
                onChange={(event) => vm.setSeasonFilter(event.target.value)}
                placeholder={t("academy.reports.filters.filterBySeason")}
                aria-label={t("academy.reports.filters.filterBySeason")}
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => void vm.fetchMetrics()}
                disabled={vm.loading}
              >
                {t("academy.reports.filters.apply")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                disabled={vm.loading}
              >
                {t("academy.reports.filters.reset")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {vm.error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academy.reports.scope.loadErrorTitle")}</AlertTitle>
            <AlertDescription className="text-xs">{vm.error}</AlertDescription>
          </Alert>
        )}

        {vm.loading && !vm.metrics ? (
          <Card className="flex min-h-48 items-center justify-center border-nx-line bg-nx-surface">
            <LoadingSpinner />
          </Card>
        ) : (
          <>
            <AnalyticsKpiCards metrics={vm.metrics} t={t} />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <TrialFunnelCard funnel={vm.metrics?.trialFunnel} t={t} />
              <ReceivablesSnapshotCard
                financialReceivables={vm.metrics?.financialReceivables}
                t={t}
              />
            </div>

            <Card className="border-nx-line bg-nx-surface p-4">
              <CardContent className="p-0">
                <div className="mb-3">
                  <h2 className="text-sm font-bold text-nx-ink">
                    {t("academy.reports.sportsSection.title")}
                  </h2>
                  <p className="text-xs text-nx-ink-3">
                    {t("academy.reports.sportsSection.subtitle")}
                  </p>
                </div>
                {vm.metrics?.enrollmentsBySport.length ? (
                  <div className="divide-y divide-nx-line">
                    {vm.metrics.enrollmentsBySport.map((sport) => (
                      <div
                        key={sport.sportId}
                        className="flex items-center justify-between gap-4 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-nx-ink">
                          {isAr
                            ? sport.sportNameAr || sport.sportNameEn
                            : sport.sportNameEn || sport.sportNameAr}
                        </span>
                        <span className="font-mono text-nx-ink-2 tabular-nums">
                          {t("academy.reports.sportsSection.summary", {
                            enrollments: sport.enrollmentCount,
                            athletes: sport.uniqueAthletesCount,
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-nx-ink-3">
                    {t("academy.reports.sportsSection.empty")}
                  </p>
                )}
              </CardContent>
            </Card>

            <GroupCapacityTable
              groups={vm.metrics?.groupCapacityUtilization.groups ?? []}
              t={t}
            />

            <SessionMetricsCard
              sessionMetrics={vm.metrics?.sessionMetrics}
              t={t}
            />
          </>
        )}

        <ExportDialog
          isOpen={vm.isExportDialogOpen}
          exporting={vm.exporting}
          datasetPermissions={vm.datasetPermissions}
          onClose={() => vm.setIsExportDialogOpen(false)}
          onDownload={vm.handleDownloadExport}
          t={t}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
