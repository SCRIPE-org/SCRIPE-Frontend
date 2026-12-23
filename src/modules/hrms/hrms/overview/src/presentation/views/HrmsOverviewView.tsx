"use client";

import React from "react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Skeleton } from "@core/ui/skeleton";
import {
  RefreshCw,
  FileSpreadsheet,
  Building2,
  Calendar,
  AlertCircle,
  LayoutDashboard,
} from "lucide-react";
import { useHrmsOverviewViewModel } from "../viewmodels/useHrmsOverviewViewModel";
import { WorkforcePulseCard } from "../components/WorkforcePulseCard";
import { AttentionPulseSection } from "../components/AttentionPulseSection";
import { AttendanceSnapshotCard } from "../components/AttendanceSnapshotCard";
import { CompensationOverviewCard } from "../components/CompensationOverviewCard";
import { OperationalReportsModal } from "../components/OperationalReportsModal";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsTime } from "../../../../shared/utils/hrmsDateFormat";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";

export function HrmsOverviewView() {
  const { t, language } = useI18n();
  const canViewReports = usePermission(HRMS_PERMISSIONS.HRMS_REPORT_VIEW);
  const vm = useHrmsOverviewViewModel();

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-nx-line">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-nx-ink">
              {t("hrms.overview.pageTitle") || "HR Management Overview"}
            </h1>
            <p className="text-xs text-nx-ink-3">
              {t("hrms.overview.pageSubtitle") ||
                "Executive pulse, workforce census, operational attention, and attendance snapshot."}
            </p>
            {vm.lastUpdated && (
              <span className="inline-block mt-0.5 text-[11px] font-mono text-nx-ink-3">
                {t("hrms.overview.lastUpdated") || "Updated"}: {formatHrmsTime(vm.lastUpdated, language)}
              </span>
            )}
          </div>
        </div>

        {/* Filters and Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Branch Filter */}
          <div className="w-[180px]">
            <Select
              value={vm.selectedBranchId || "all"}
              onValueChange={(val) => vm.setSelectedBranchId(val === "all" ? "" : val)}
            >
              <SelectTrigger className="h-9 text-xs border-nx-line bg-nx-surface text-nx-ink">
                <Building2 className="h-3.5 w-3.5 me-1.5 text-nx-ink-3" />
                <SelectValue placeholder={t("hrms.overview.allBranches") || "All Branches"} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink text-xs">
                <SelectItem value="all">
                  {t("hrms.overview.allBranches") || "All Branches"}
                </SelectItem>
                {vm.branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* As-Of Date Picker */}
          <div className="relative">
            <Calendar className="absolute start-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-nx-ink-3 pointer-events-none" />
            <Input
              type="date"
              className="h-9 ps-8 pe-3 text-xs border-nx-line bg-nx-surface text-nx-ink font-mono"
              value={vm.asOfDate}
              onChange={(e) => vm.setAsOfDate(e.target.value)}
            />
          </div>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            className="h-9 border-nx-line bg-nx-surface hover:bg-nx-raised text-nx-ink text-xs px-3"
            onClick={vm.refreshOverview}
            disabled={vm.isLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 me-1.5 ${vm.isLoading ? "animate-spin" : ""}`} />
            <span>{t("common.refresh") || "Refresh"}</span>
          </Button>

          {/* Reports Modal Launcher */}
          {canViewReports && (
            <Button
              size="sm"
              className="h-9 bg-nx-accent-fill text-nx-on-fill hover:bg-nx-accent-fill opacity-90 font-semibold text-xs px-3 shadow-none"
              onClick={() => vm.setIsReportsModalOpen(true)}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 me-1.5" />
              <span>{t("hrms.overview.actionReports") || "Operational Reports"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {vm.isLoading && !vm.overview && (
        <div className="space-y-6">
          <Skeleton className="h-44 w-full rounded-xl bg-nx-raised" />
          <Skeleton className="h-44 w-full rounded-xl bg-nx-raised" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-48 w-full rounded-xl bg-nx-raised" />
            <Skeleton className="h-48 w-full rounded-xl bg-nx-raised" />
          </div>
        </div>
      )}

      {/* Error Banner */}
      {vm.error && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-xs text-destructive flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{vm.error}</span>
        </div>
      )}

      {/* Empty State */}
      {!vm.isLoading && !vm.error && !vm.overview && (
        <div className="rounded-xl border border-nx-line bg-nx-surface p-12 text-center text-nx-ink">
          <AlertCircle className="mx-auto h-8 w-8 text-nx-ink-3 mb-2" />
          <h3 className="text-sm font-semibold">
            {t("hrms.overview.emptyStateTitle") || "No Workforce Data Available"}
          </h3>
          <p className="text-xs text-nx-ink-3 mt-1">
            {t("hrms.overview.emptyStateDesc") ||
              "No staff records match the current filter criteria or branch selection."}
          </p>
        </div>
      )}

      {/* Dashboard Content */}
      {vm.overview && (
        <div className="space-y-6">
          {/* Block 1: Workforce Pulse */}
          <WorkforcePulseCard workforce={vm.overview.workforce} />

          {/* Block 2: Operational Attention Pulse */}
          <AttentionPulseSection
            attention={vm.overview.attention}
            onOpenContractsReport={
              canViewReports
                ? () => {
                    vm.setActiveReportTab("contracts");
                    vm.setIsReportsModalOpen(true);
                  }
                : undefined
            }
          />

          {/* Block 3 & 4: Attendance Snapshot & Compensation Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AttendanceSnapshotCard attendance={vm.overview.attendance} />
            <CompensationOverviewCard compensation={vm.overview.compensation} />
          </div>
        </div>
      )}

      {/* Operational Reports Modal */}
      {canViewReports && (
        <OperationalReportsModal
          isOpen={vm.isReportsModalOpen}
          onClose={() => vm.setIsReportsModalOpen(false)}
          activeTab={vm.activeReportTab}
          onTabChange={vm.setActiveReportTab}
          censusData={vm.workforceCensus}
          isLoadingCensus={vm.isLoadingCensus}
          censusPage={vm.censusPage}
          censusSearch={vm.censusSearch}
          onSearchChange={vm.setCensusSearch}
          censusStatus={vm.censusStatus}
          onStatusChange={vm.setCensusStatus}
          onCensusPageChange={(p) => vm.loadWorkforceCensus(p)}
          contractsData={vm.expiringContracts}
          isLoadingContracts={vm.isLoadingContracts}
          contractsPage={vm.contractsPage}
          contractsDaysAhead={vm.contractsDaysAhead}
          onDaysAheadChange={(d) => {
            vm.setContractsDaysAhead(d);
            vm.loadExpiringContracts(1, d);
          }}
          onContractsPageChange={(p) => vm.loadExpiringContracts(p)}
        />
      )}
    </div>
  );
}
