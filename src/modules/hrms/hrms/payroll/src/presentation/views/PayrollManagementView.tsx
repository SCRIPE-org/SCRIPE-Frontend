"use client";

import { useCallback, useMemo, useState } from "react";
import { Card } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, formatHrmsDateTime } from "../../../../shared/utils/hrmsDateFormat";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import type { PayrollEmployeeSummary } from "../../domain/entities/PayrollEntities";
import { usePayrollViewModel } from "../viewmodels/usePayrollViewModel";
import {
  CreatePeriodModal,
  GenerateRunModal,
  RecalculateRunModal,
  FinalizeRunModal,
  RecordPaymentModal,
  PayslipModal,
  EmployeeBreakdownDrawer,
} from "../components";
import { PayrollBankFilesDialog } from "../components/PayrollBankFilesDialog";
import {
  Calendar,
  DollarSign,
  Users,
  AlertTriangle,
  RotateCw,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  CreditCard,
  Landmark,
  Printer,
  ShieldCheck,
} from "lucide-react";

export function PayrollManagementView() {
  const { t, language } = useI18n();
  const vm = usePayrollViewModel();
  const canCalculate = usePermission(HRMS_PERMISSIONS.PAYROLL_CALCULATE);
  const canApprove = usePermission(HRMS_PERMISSIONS.PAYROLL_APPROVE);
  const canViewSensitive = usePermission(HRMS_PERMISSIONS.PAYROLL_VIEW_SENSITIVE);
  const canViewBankFiles = usePermission(HRMS_PERMISSIONS.PAYROLL_BANK_FILE_VIEW);
  const canExportBankFiles = usePermission(HRMS_PERMISSIONS.PAYROLL_BANK_FILE_EXPORT);
  const [isBankFilesOpen, setIsBankFilesOpen] = useState(false);

  const localizeStatus = useCallback(
    (status: string) => {
      switch (status) {
        case "Open":
          return t("hrms.payroll.statusOpen");
        case "Closed":
          return t("hrms.payroll.statusClosed");
        case "Draft":
          return t("hrms.payroll.statusDraft");
        case "NeedsReview":
          return t("hrms.payroll.statusNeedsReview");
        case "ReadyForApproval":
          return t("hrms.payroll.statusReadyForApproval");
        case "Finalized":
          return t("hrms.payroll.statusFinalized");
        default:
          return status;
      }
    },
    [t],
  );

  const localizeWageBasis = useCallback(
    (basis: string) => {
      switch (basis) {
        case "Monthly":
          return t("hrms.payroll.wageBasisMonthly");
        case "Daily":
          return t("hrms.payroll.wageBasisDaily");
        case "Hourly":
          return t("hrms.payroll.wageBasisHourly");
        default:
          return basis;
      }
    },
    [t],
  );

  const currentPeriod = useMemo(
    () => vm.periods.find((p) => p.id === vm.selectedPeriodId) || null,
    [vm.periods, vm.selectedPeriodId],
  );

  const filteredEmployees = useMemo(() => {
    if (!vm.selectedRun) return [];
    let list = vm.selectedRun.employees;

    if (vm.filterReviewOnly) {
      list = list.filter((e) => e.requiresReview);
    }

    if (vm.searchQuery.trim()) {
      const q = vm.searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.staffName.toLowerCase().includes(q) ||
          (e.employeeCode && e.employeeCode.toLowerCase().includes(q)) ||
          (e.departmentName && e.departmentName.toLowerCase().includes(q)),
      );
    }

    return list;
  }, [vm.selectedRun, vm.filterReviewOnly, vm.searchQuery]);

  return (
    <div className="space-y-6 text-nx-ink">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
              {t("hrms.payroll.title")}
            </h1>
            {vm.selectedRun?.isFinalized ? (
              <Badge className="border-success/20 bg-success/10 text-success">
                <CheckCircle2 className="me-1 h-3 w-3 inline" />
                {t("hrms.payroll.statusFinalized")}
              </Badge>
            ) : (
              <Badge className="border-primary/20 bg-primary/10 text-primary">
                {t("hrms.payroll.notYetStatutorilyFinal")}
              </Badge>
            )}
          </div>
          <p className="text-xs text-nx-ink-2 mt-1">{t("hrms.payroll.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCalculate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => vm.setIsCreatePeriodOpen(true)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
            >
              <Plus className="me-1.5 h-3.5 w-3.5" />
              {t("hrms.payroll.createPeriod")}
            </Button>
          )}

          {canCalculate && currentPeriod && currentPeriod.isOpen && !vm.selectedRun && (
            <Button size="sm" onClick={() => vm.setIsGenerateRunOpen(true)} className="font-medium">
              <RotateCw className="me-1.5 h-3.5 w-3.5" />
              {t("hrms.payroll.generateDraft")}
            </Button>
          )}

          {canApprove && vm.selectedRun && vm.selectedRun.isDraft && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => vm.setIsFinalizeOpen(true)}
              className="border-warning/40 bg-warning/10 text-warning hover:bg-warning/20 font-medium"
            >
              <Lock className="me-1.5 h-3.5 w-3.5" />
              {t("hrms.payroll.finalize")}
            </Button>
          )}

          {(canViewBankFiles || canExportBankFiles) && vm.selectedRun && vm.selectedRun.isFinalized && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsBankFilesOpen(true)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
            >
              <Landmark className="me-1.5 h-3.5 w-3.5" />
              {t("hrms.payrollBankFiles.button")}
            </Button>
          )}

          {canApprove &&
            vm.selectedRun &&
            vm.selectedRun.isFinalized &&
            vm.selectedRun.paymentStatus !== "Reconciled" && (
            <Button
              size="sm"
              onClick={() => vm.setIsRecordPaymentOpen(true)}
              className="font-medium"
            >
              <CreditCard className="me-1.5 h-3.5 w-3.5" />
              {t("hrms.payroll.addPaymentReference")}
            </Button>
          )}
        </div>
      </div>

      {/* Period Selection Bar */}
      <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-nx-ink-3" />
            <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("hrms.payroll.periodName")}:
            </span>
            <div className="w-64">
              <Select
                value={vm.selectedPeriodId}
                onValueChange={(val) => vm.setSelectedPeriodId(val)}
                disabled={vm.isLoadingPeriods || vm.periods.length === 0}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("hrms.payroll.selectPeriod")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {vm.periods.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.periodName} ({formatHrmsDate(p.startDate, language)} -{" "}
                      {formatHrmsDate(p.endDate, language)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {currentPeriod && (
            <div className="flex items-center gap-4 text-xs text-nx-ink-2">
              <div>
                <span className="text-nx-ink-3">{t("hrms.payroll.startDate")}: </span>
                <span className="font-mono font-medium" dir="ltr">
                  {formatHrmsDate(currentPeriod.startDate, language)}
                </span>
              </div>
              <div>
                <span className="text-nx-ink-3">{t("hrms.payroll.endDate")}: </span>
                <span className="font-mono font-medium" dir="ltr">
                  {formatHrmsDate(currentPeriod.endDate, language)}
                </span>
              </div>
              <Badge
                variant="outline"
                className={
                  currentPeriod.isOpen
                    ? "border-success/20 bg-success/10 text-success"
                    : "border-nx-line bg-nx-raised text-nx-ink-3"
                }
              >
                {localizeStatus(currentPeriod.status)}
              </Badge>
            </div>
          )}
        </div>
      </Card>

      {/* Run Information & Metrics */}
      {vm.selectedRun ? (
        <div className="space-y-4">
          {/* Statutory / Finalized Notice Banner */}
          <div
            className={`rounded-xl border p-4 text-xs flex items-start gap-3 ${
              vm.selectedRun.isFinalized
                ? "border-success/30 bg-success/5 text-nx-ink"
                : "border-primary/20 bg-primary/5 text-nx-ink-2"
            }`}
          >
            {vm.selectedRun.isFinalized ? (
              <ShieldCheck className="h-5 w-5 text-success shrink-0 mt-0.5" />
            ) : (
              <FileSpreadsheet className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div
                className={`font-semibold uppercase tracking-wide break-words ${
                  vm.selectedRun.isFinalized ? "text-success" : "text-primary"
                }`}
              >
                {vm.selectedRun.isFinalized
                  ? `${t("hrms.payroll.finalizedSnapshotTitle")}${
                      vm.selectedRun.finalizedAtUtc
                        ? ` (${formatHrmsDateTime(vm.selectedRun.finalizedAtUtc, language)})`
                        : ""
                    }`
                  : t("hrms.payroll.notYetStatutorilyFinal")}
              </div>
              <p className="mt-0.5 text-nx-ink-2 break-words">
                {vm.selectedRun.isFinalized
                  ? t("hrms.payroll.finalizedSnapshotDesc", {
                      by: vm.selectedRun.finalizedBy || t("hrms.payroll.authorizedOperator"),
                    })
                  : t("hrms.payroll.draftNotice")}
              </p>
              {vm.selectedRun.paymentReference &&
                (vm.selectedRun.paymentStatus === "Reconciled" ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-success/30 bg-success/10 text-success max-w-full whitespace-normal break-all text-start"
                    >
                      <CheckCircle2 className="me-1 h-3 w-3 inline" />
                      {t("hrms.payroll.paymentReference")}: {vm.selectedRun.paymentMethod} -{" "}
                      {vm.selectedRun.paymentReference}
                    </Badge>
                    <span className="text-[11px] text-success">
                      ({t("hrms.payroll.reconciledNotice")})
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className="border-info/30 bg-info/10 text-info max-w-full whitespace-normal break-all text-start"
                    >
                      {t("hrms.payroll.paymentReference")}: {vm.selectedRun.paymentMethod} -{" "}
                      {vm.selectedRun.paymentReference}
                    </Badge>
                    <span className="text-[11px] text-nx-ink-3">
                      ({t("hrms.payroll.unverifiedNotice")})
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("hrms.payroll.runNumber")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="font-mono text-xl font-bold text-nx-ink">
                  {vm.selectedRun.runNumber}
                </span>
                <p className="text-[11px] text-nx-ink-3 mt-0.5">
                  {localizeStatus(vm.selectedRun.status)}
                </p>
              </div>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("hrms.payroll.totalGross")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="font-mono text-xl font-bold text-nx-ink">
                  {canViewSensitive && !vm.selectedRun.isRedacted
                    ? `${vm.selectedRun.currency ?? "EGP"} ${vm.selectedRun.totalGrossEarnings.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    : "••••••"}
                </span>
                <p className="text-[11px] text-nx-ink-3 mt-0.5">
                  {t("hrms.payroll.acrossStaffCount", { count: vm.selectedRun.totalStaffCount })}
                </p>
              </div>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("hrms.payroll.totalNet")}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-success/20 bg-success/10 text-success">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="font-mono text-xl font-bold text-nx-ink">
                  {canViewSensitive && !vm.selectedRun.isRedacted
                    ? `${vm.selectedRun.currency ?? "EGP"} ${vm.selectedRun.totalNetPay.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`
                    : "••••••"}
                </span>
                <p className="text-[11px] text-nx-ink-3 mt-0.5">
                  {t("hrms.payroll.netPayableAfterWithholdings")}
                </p>
              </div>
            </Card>

            <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 text-nx-ink hover:border-nx-line-hi">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("hrms.payroll.needsReviewCount")}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    vm.selectedRun.hasReviewItems
                      ? "border-warning/30 bg-warning/10 text-warning"
                      : "border-success/20 bg-success/10 text-success"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2">
                <span className="font-mono text-2xl font-bold text-nx-ink">
                  {vm.selectedRun.needsReviewCount}
                </span>
                <p className="text-[11px] text-nx-ink-3 mt-0.5">
                  {vm.selectedRun.hasReviewItems
                    ? t("hrms.payroll.itemsRequireReviewAttention")
                    : t("hrms.payroll.zeroAnomaliesFlagged")}
                </p>
              </div>
            </Card>
          </div>

          {/* Action Row & Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-64">
                <Search className="absolute start-2.5 top-2.5 h-3.5 w-3.5 text-nx-ink-3" />
                <Input
                  className="ps-8 text-xs border-nx-line bg-nx-surface text-nx-ink"
                  placeholder={t("hrms.payroll.searchPlaceholder")}
                  value={vm.searchQuery}
                  onChange={(e) => vm.setSearchQuery(e.target.value)}
                />
              </div>

              <Button
                variant={vm.filterReviewOnly ? "default" : "outline"}
                size="sm"
                onClick={() => vm.setFilterReviewOnly(!vm.filterReviewOnly)}
                className={
                  vm.filterReviewOnly
                    ? "border-warning/50 bg-warning/15 text-warning hover:bg-warning/25 text-xs font-medium"
                    : "border-nx-line text-nx-ink hover:bg-nx-raised text-xs"
                }
              >
                <AlertTriangle className="me-1.5 h-3.5 w-3.5" />
                {t("hrms.payroll.filterReviewOnly")} ({vm.selectedRun.needsReviewCount})
              </Button>
            </div>

            {canCalculate && vm.selectedRun.isDraft && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => vm.setIsRecalculateOpen(true)}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised text-xs"
              >
                <RotateCw className="me-1.5 h-3.5 w-3.5" />
                {t("hrms.payroll.recalculate")}
              </Button>
            )}
          </div>

          {/* Employee Results Table (Unified Data Workbench) */}
          <TanStackCrudTable<PayrollEmployeeSummary>
            tableId="hrms.payroll.employees"
            data={filteredEmployees}
            columns={
              [
                {
                  key: "staffName",
                  label: t("hrms.payroll.employee"),
                  sortable: true,
                  render: (_v, emp) => (
                    <div>
                      <div className="font-medium text-nx-ink">{emp.staffName}</div>
                      {emp.employeeCode && (
                        <span className="font-mono text-[11px] text-nx-ink-3" dir="ltr">
                          {emp.employeeCode}
                        </span>
                      )}
                    </div>
                  ),
                },
                {
                  key: "departmentName",
                  label: t("hrms.payroll.department"),
                  hideOnMobile: true,
                  render: (_v, emp) => (
                    <span className="text-nx-ink-2">
                      {emp.departmentName || t("hrms.payroll.generalDepartment")}
                    </span>
                  ),
                },
                {
                  key: "wageBasis",
                  label: t("hrms.payroll.wageBasis"),
                  render: (_v, emp) => (
                    <Badge variant="outline" className="border-nx-line bg-nx-surface">
                      {localizeWageBasis(emp.wageBasis)}
                    </Badge>
                  ),
                },
                {
                  key: "payableUnits",
                  label: t("hrms.payroll.payableUnits"),
                  align: "end",
                  render: (_v, emp) => (
                    <span className="font-mono text-nx-ink-2">
                      {emp.payableUnits.toLocaleString()}
                    </span>
                  ),
                },
                {
                  key: "grossEarnings",
                  label: t("hrms.payroll.grossEarnings"),
                  align: "end",
                  render: (_v, emp) => (
                    <span className="font-mono font-medium text-nx-ink" dir="ltr">
                      {canViewSensitive
                        ? `EGP ${emp.grossEarnings.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : "••••••"}
                    </span>
                  ),
                },
                {
                  key: "netPayable",
                  label: t("hrms.payroll.netPayable"),
                  align: "end",
                  render: (_v, emp) => (
                    <span className="font-mono font-bold text-nx-ink" dir="ltr">
                      {canViewSensitive
                        ? `EGP ${emp.netPayable.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : "••••••"}
                    </span>
                  ),
                },
                {
                  key: "requiresReview",
                  label: t("hrms.payroll.status"),
                  align: "center",
                  render: (_v, emp) => (
                    <CellStatusDot
                      label={
                        emp.requiresReview
                          ? t("hrms.payroll.reviewRequired")
                          : t("hrms.payroll.statusReady")
                      }
                      tone={emp.requiresReview ? "warning" : "success"}
                    />
                  ),
                },
              ] satisfies DataGridColumn<PayrollEmployeeSummary>[]
            }
            loading={vm.isLoadingRunDetails}
            hideToolbar
            hidePagination
            enableResponsiveColumns
            stickyActions={canViewSensitive}
            emptyMessage={t("hrms.payroll.noEmployeesMatchFilters")}
            renderRowActionButtons={
              canViewSensitive
                ? (emp) => (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => vm.openPayslip(emp.id)}
                        className="h-7 px-2 text-xs text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                      >
                        <Printer className="me-1 h-3.5 w-3.5" />
                        {t("hrms.payroll.viewPayslip")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => vm.openEmployeeBreakdown(vm.selectedRun!.id, emp.id)}
                        className="h-7 px-2 text-xs text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised"
                      >
                        <Eye className="me-1 h-3.5 w-3.5" />
                        {t("hrms.payroll.viewDetails")}
                      </Button>
                    </div>
                  )
                : undefined
            }
          />
        </div>
      ) : (
        /* Empty Run State */
        <Card className="border-nx-line bg-nx-surface p-12 text-center text-nx-ink">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-nx-line bg-nx-raised text-nx-ink-3">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-nx-ink">
            {vm.periods.length === 0 ? t("hrms.payroll.emptyPeriods") : t("hrms.payroll.emptyRuns")}
          </h3>
          <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
            {vm.periods.length === 0
              ? t("hrms.payroll.emptyPeriodsHint")
              : t("hrms.payroll.emptyRunsHint")}
          </p>
          {canCalculate && (
            <div className="mt-6 flex justify-center gap-3">
              {vm.periods.length === 0 ? (
                <Button onClick={() => vm.setIsCreatePeriodOpen(true)} className="text-xs">
                  <Plus className="me-1.5 h-3.5 w-3.5" />
                  {t("hrms.payroll.createPeriod")}
                </Button>
              ) : (
                <Button onClick={() => vm.setIsGenerateRunOpen(true)} className="text-xs">
                  <RotateCw className="me-1.5 h-3.5 w-3.5" />
                  {t("hrms.payroll.generateDraft")}
                </Button>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Modals & Drawers */}
      <CreatePeriodModal
        isOpen={vm.isCreatePeriodOpen}
        onClose={() => vm.setIsCreatePeriodOpen(false)}
        onSubmit={vm.createPeriod}
      />

      {currentPeriod && (
        <GenerateRunModal
          payrollPeriodId={currentPeriod.id}
          periodName={currentPeriod.periodName}
          isOpen={vm.isGenerateRunOpen}
          onClose={() => vm.setIsGenerateRunOpen(false)}
          onSubmit={vm.generateDraftRun}
        />
      )}

      {vm.selectedRun && (
        <RecalculateRunModal
          runId={vm.selectedRun.id}
          runTitle={vm.selectedRun.title}
          isOpen={vm.isRecalculateOpen}
          onClose={() => vm.setIsRecalculateOpen(false)}
          onSubmit={vm.recalculateRun}
        />
      )}

      <FinalizeRunModal
        isOpen={vm.isFinalizeOpen}
        onClose={() => vm.setIsFinalizeOpen(false)}
        onConfirm={vm.finalizeRun}
        isLoading={false}
        runNumber={vm.selectedRun?.runNumber}
        needsReviewCount={vm.selectedRun?.needsReviewCount}
      />

      <RecordPaymentModal
        isOpen={vm.isRecordPaymentOpen}
        onClose={() => vm.setIsRecordPaymentOpen(false)}
        onSubmit={vm.recordPaymentReference}
        isLoading={false}
        runNumber={vm.selectedRun?.runNumber}
      />

      {isBankFilesOpen && (
        <PayrollBankFilesDialog
          open={isBankFilesOpen}
          onOpenChange={setIsBankFilesOpen}
          payrollRunId={vm.selectedRun?.id}
          runNumber={vm.selectedRun?.runNumber}
        />
      )}

      <PayslipModal
        payslip={vm.selectedPayslip}
        isOpen={vm.isPayslipOpen}
        onClose={vm.closePayslip}
        isLoading={vm.isLoadingPayslip}
      />

      <EmployeeBreakdownDrawer
        detail={vm.selectedEmployeeDetail}
        isOpen={!!vm.selectedEmployeeDetail}
        onClose={vm.closeEmployeeBreakdown}
        isLoading={vm.isLoadingEmployeeDetail}
      />
    </div>
  );
}
