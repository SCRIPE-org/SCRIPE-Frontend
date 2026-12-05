"use client";

import React, { useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { FileText, Users, Search, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { sanitizeCsvCell } from "@core/common/sanitize-csv";
import { sanitizeFilename } from "@core/common/sanitize";
import {
  WorkforceCensusItem,
  ExpiringContractItem,
  type PagedResultDto,
} from "../../domain/entities/HrmsOverview";
import { useI18n } from "@core/providers/i18n-provider";

type CensusRow = { id: string; item: WorkforceCensusItem };
type ExpiringContractRow = { id: string; item: ExpiringContractItem };

interface OperationalReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: "workforce" | "contracts";
  onTabChange: (tab: "workforce" | "contracts") => void;

  // Census Report
  censusData: PagedResultDto<WorkforceCensusItem> | null;
  isLoadingCensus: boolean;
  censusPage: number;
  censusSearch: string;
  onSearchChange: (search: string) => void;
  censusStatus: string;
  onStatusChange: (status: string) => void;
  onCensusPageChange: (page: number) => void;

  // Contracts Report
  contractsData: PagedResultDto<ExpiringContractItem> | null;
  isLoadingContracts: boolean;
  contractsPage: number;
  contractsDaysAhead: number;
  onDaysAheadChange: (days: number) => void;
  onContractsPageChange: (page: number) => void;
}

export const OperationalReportsModal: React.FC<OperationalReportsModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  censusData,
  isLoadingCensus,
  censusPage,
  censusSearch,
  onSearchChange,
  censusStatus,
  onStatusChange,
  onCensusPageChange,
  contractsData,
  isLoadingContracts,
  contractsPage,
  contractsDaysAhead,
  onDaysAheadChange,
  onContractsPageChange,
}) => {
  const { t, language } = useI18n();

  const resolveCensusDeptName = (item: WorkforceCensusItem) => {
    if (language === "ar") {
      return (
        item.primaryDepartmentNameAr ||
        item.primaryDepartmentName ||
        item.primaryDepartmentNameEn ||
        ""
      );
    }
    return (
      item.primaryDepartmentNameEn ||
      item.primaryDepartmentName ||
      item.primaryDepartmentNameAr ||
      ""
    );
  };

  const censusRows = useMemo<CensusRow[]>(
    () => (censusData?.items ?? []).map((item) => ({ id: item.staffMemberId, item })),
    [censusData?.items],
  );

  const contractRows = useMemo<ExpiringContractRow[]>(
    () => (contractsData?.items ?? []).map((item) => ({ id: item.contractId, item })),
    [contractsData?.items],
  );

  const censusColumns = useMemo<DataGridColumn<CensusRow>[]>(
    () => [
      {
        key: "employeeCode",
        label: "Code",
        render: (_v, { item }) => (
          <span className="font-mono text-primary font-semibold" dir="ltr">
            {item.employeeCode}
          </span>
        ),
      },
      {
        key: "fullName",
        label: "Full Name",
        render: (_v, { item }) => <span className="font-medium text-nx-ink">{item.fullName}</span>,
      },
      {
        key: "jobTitle",
        label: "Job Title",
        hideOnMobile: true,
        render: (_v, { item }) => <span className="text-nx-ink-2">{item.jobTitle || "—"}</span>,
      },
      {
        key: "jobGradeName",
        label: "Grade",
        hideOnMobile: true,
        render: (_v, { item }) => <span className="text-nx-ink-3">{item.jobGradeName || "—"}</span>,
      },
      {
        key: "homeBranchName",
        label: t("hrms.overview.censusBranch"),
        hideOnMobile: true,
        render: (_v, { item }) => (
          <span className="text-nx-ink-2">{item.homeBranchName || "—"}</span>
        ),
      },
      {
        key: "department",
        label: t("hrms.overview.censusDepartment"),
        hideOnMobile: true,
        render: (_v, { item }) => (
          <span className="text-nx-ink-2">{resolveCensusDeptName(item) || "—"}</span>
        ),
      },
      {
        key: "hireDate",
        label: "Hire Date",
        hideOnMobile: true,
        render: (_v, { item }) => (
          <span className="font-mono text-nx-ink-3" dir="ltr">
            {item.hireDate}
          </span>
        ),
      },
      {
        key: "status",
        label: "Status",
        align: "end",
        render: (_v, { item }) => (
          <CellStatusDot
            label={item.status}
            tone={
              item.status === "Active"
                ? "success"
                : item.status === "PendingStart"
                  ? "info"
                  : "neutral"
            }
          />
        ),
      },
    ],
    [language, t],
  );

  const contractColumns = useMemo<DataGridColumn<ExpiringContractRow>[]>(
    () => [
      {
        key: "contractNumber",
        label: "Contract No.",
        render: (_v, { item }) => (
          <span className="font-mono text-primary font-semibold" dir="ltr">
            {item.contractNumber}
          </span>
        ),
      },
      {
        key: "staffName",
        label: "Staff Member",
        render: (_v, { item }) => <span className="font-medium text-nx-ink">{item.staffName}</span>,
      },
      {
        key: "contractType",
        label: "Type",
        render: (_v, { item }) => <span className="text-nx-ink-2">{item.contractType}</span>,
      },
      {
        key: "endDate",
        label: "Effective End",
        render: (_v, { item }) => (
          <span className="font-mono text-nx-ink" dir="ltr">
            {item.endDate || "—"}
          </span>
        ),
      },
      {
        key: "daysRemaining",
        label: "Days Left",
        render: (_v, { item }) => (
          <span className="font-mono font-semibold text-warning">{item.daysRemaining} days</span>
        ),
      },
      {
        key: "status",
        label: "Status",
        align: "end",
        render: (_v, { item }) => <CellStatusDot label={item.status} tone="warning" />,
      },
    ],
    [],
  );

  const downloadCsv = (filename: string, content: string) => {
    const blob = new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", sanitizeFilename(filename));
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleExportCensus = () => {
    if (!censusData || !censusData.items.length) return;
    const headers = [
      "Employee Code",
      "Full Name",
      "Job Title",
      "Grade",
      "Branch",
      "Department",
      "Hire Date",
      "Status",
    ].map(sanitizeCsvCell);
    const rows = censusData.items.map((i) => [
      sanitizeCsvCell(i.employeeCode),
      sanitizeCsvCell(i.fullName),
      sanitizeCsvCell(i.jobTitle || ""),
      sanitizeCsvCell(i.jobGradeName || ""),
      sanitizeCsvCell(i.homeBranchName || ""),
      sanitizeCsvCell(resolveCensusDeptName(i)),
      sanitizeCsvCell(i.hireDate || ""),
      sanitizeCsvCell(i.status),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    downloadCsv(`workforce-census-${new Date().toISOString().split("T")[0]}.csv`, csv);
  };

  const handleExportContracts = () => {
    if (!contractsData || !contractsData.items.length) return;
    const headers = [
      "Contract Number",
      "Staff Name",
      "Contract Type",
      "End Date",
      "Days Remaining",
      "Status",
    ].map(sanitizeCsvCell);
    const rows = contractsData.items.map((i) => [
      sanitizeCsvCell(i.contractNumber),
      sanitizeCsvCell(i.staffName),
      sanitizeCsvCell(i.contractType),
      sanitizeCsvCell(i.endDate || ""),
      sanitizeCsvCell(i.daysRemaining),
      sanitizeCsvCell(i.status),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    downloadCsv(`expiring-contracts-${new Date().toISOString().split("T")[0]}.csv`, csv);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader className="border-b border-nx-line pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <FileText className="h-4 w-4" />
              </div>
              <DialogTitle className="text-lg font-semibold text-nx-ink">
                {t("hrms.overview.reportsModalTitle") || "HR Operational Reports"}
              </DialogTitle>
            </div>
            {/* Tab switch buttons */}
            <div className="flex items-center rounded-lg border border-nx-line bg-nx-raised p-0.5">
              <Button
                variant={activeTab === "workforce" ? "default" : "ghost"}
                size="sm"
                className={`h-7 px-3 text-xs ${
                  activeTab === "workforce"
                    ? "bg-nx-accent-fill text-nx-on-fill font-semibold shadow-none"
                    : "text-nx-ink-2 hover:text-nx-ink"
                }`}
                onClick={() => onTabChange("workforce")}
              >
                <Users className="h-3.5 w-3.5 me-1.5" />
                <span>{t("hrms.overview.reportTabCensus") || "Workforce Census"}</span>
              </Button>
              <Button
                variant={activeTab === "contracts" ? "default" : "ghost"}
                size="sm"
                className={`h-7 px-3 text-xs ${
                  activeTab === "contracts"
                    ? "bg-nx-accent-fill text-nx-on-fill font-semibold shadow-none"
                    : "text-nx-ink-2 hover:text-nx-ink"
                }`}
                onClick={() => onTabChange("contracts")}
              >
                <FileText className="h-3.5 w-3.5 me-1.5" />
                <span>{t("hrms.overview.reportTabContracts") || "Expiring Contracts"}</span>
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* TAB 1: WORKFORCE CENSUS */}
        {activeTab === "workforce" && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-nx-ink-3" />
                <Input
                  className="ps-9 h-9 text-xs border-nx-line bg-nx-raised text-nx-ink"
                  placeholder={
                    t("hrms.overview.searchPlaceholder") || "Search by employee code, name..."
                  }
                  value={censusSearch}
                  onChange={(e) => onSearchChange(e.target.value)}
                />
              </div>
              <Select
                value={censusStatus || "all"}
                onValueChange={(val) => onStatusChange(val === "all" ? "" : val)}
              >
                <SelectTrigger className="w-[140px] h-9 text-xs border-nx-line bg-nx-raised text-nx-ink">
                  <SelectValue placeholder={t("hrms.overview.filterStatus") || "Status..."} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink text-xs">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="PendingStart">Pending Start</SelectItem>
                  <SelectItem value="Ended">Ended</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3 text-xs border-nx-line bg-nx-raised hover:bg-nx-raised text-nx-ink shrink-0"
                onClick={handleExportCensus}
                disabled={!censusData || !censusData.items.length}
              >
                <Download className="h-3.5 w-3.5 me-1.5" />
                <span>{t("hrms.overview.exportCsv") || "Export CSV"}</span>
              </Button>
            </div>

            <TanStackCrudTable<CensusRow>
              tableId="hrms.reports.census"
              data={censusRows}
              columns={censusColumns}
              loading={isLoadingCensus}
              hideToolbar
              hidePagination
              enableResponsiveColumns
              emptyMessage="No workforce records found matching the filters."
            />

            {/* Pagination Controls */}
            {censusData && censusData.totalCount > 15 && (
              <div className="flex items-center justify-between pt-2 text-xs text-nx-ink-3">
                <span>
                  Showing {(censusPage - 1) * 15 + 1} to{" "}
                  {Math.min(censusPage * 15, censusData.totalCount)} of {censusData.totalCount}{" "}
                  staff
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 border-nx-line text-nx-ink"
                    disabled={censusPage <= 1}
                    onClick={() => onCensusPageChange(censusPage - 1)}
                  >
                    <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Button>
                  <span className="px-2 font-mono">{censusPage}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 border-nx-line text-nx-ink"
                    disabled={censusPage * 15 >= censusData.totalCount}
                    onClick={() => onCensusPageChange(censusPage + 1)}
                  >
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EXPIRING CONTRACTS */}
        {activeTab === "contracts" && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-nx-ink-3">
                Viewing contracts scheduled to terminate within selected window.
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-nx-ink-3 font-medium">Horizon:</span>
                <Select
                  value={contractsDaysAhead.toString()}
                  onValueChange={(val) => onDaysAheadChange(parseInt(val, 10))}
                >
                  <SelectTrigger className="w-[120px] h-8 text-xs border-nx-line bg-nx-raised text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink text-xs">
                    <SelectItem value="30">Next 30 Days</SelectItem>
                    <SelectItem value="60">Next 60 Days</SelectItem>
                    <SelectItem value="90">Next 90 Days</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5 text-xs border-nx-line bg-nx-raised hover:bg-nx-raised text-nx-ink"
                  onClick={handleExportContracts}
                  disabled={!contractsData || !contractsData.items.length}
                >
                  <Download className="h-3.5 w-3.5 me-1.5" />
                  <span>{t("hrms.overview.exportCsv") || "Export CSV"}</span>
                </Button>
              </div>
            </div>

            <TanStackCrudTable<ExpiringContractRow>
              tableId="hrms.reports.expiring-contracts"
              data={contractRows}
              columns={contractColumns}
              loading={isLoadingContracts}
              hideToolbar
              hidePagination
              enableResponsiveColumns
              emptyMessage="No expiring contracts found in the selected horizon."
            />

            {/* Pagination Controls */}
            {contractsData && contractsData.totalCount > 15 && (
              <div className="flex items-center justify-between pt-2 text-xs text-nx-ink-3">
                <span>
                  Showing {(contractsPage - 1) * 15 + 1} to{" "}
                  {Math.min(contractsPage * 15, contractsData.totalCount)} of{" "}
                  {contractsData.totalCount} contracts
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 border-nx-line text-nx-ink"
                    disabled={contractsPage <= 1}
                    onClick={() => onContractsPageChange(contractsPage - 1)}
                  >
                    <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Button>
                  <span className="px-2 font-mono">{contractsPage}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0 border-nx-line text-nx-ink"
                    disabled={contractsPage * 15 >= contractsData.totalCount}
                    onClick={() => onContractsPageChange(contractsPage + 1)}
                  >
                    <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
