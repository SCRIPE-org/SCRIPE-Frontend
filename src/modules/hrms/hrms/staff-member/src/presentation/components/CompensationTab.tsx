"use client";

import React, { useMemo, useState } from "react";
import { Card } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Skeleton } from "@core/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import {
  StaffCompensationSummary,
  CompensationRecord,
  type RegisterCompensationRequestDto,
} from "../../domain/entities/CompensationRecord";
import {
  CompensationComponent,
  CompensationComponentsSummary,
  type CreateCompensationComponentRequestDto,
} from "../../domain/entities/CompensationComponent";
import type {
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
} from "../../data/models/CompensationComponentModels";
import { RegisterCompensationModal } from "./RegisterCompensationModal";
import {
  CreateCompensationComponentModal,
  type CompensationComponentModalMode,
} from "./CreateCompensationComponentModal";
import {
  Banknote,
  Plus,
  ShieldCheck,
  FileText,
  Calendar,
  Lock,
  History,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Tag,
  XCircle,
  Edit3,
} from "lucide-react";

interface CompensationTabProps {
  summary: StaffCompensationSummary | null;
  componentsSummary: CompensationComponentsSummary | null;
  isLoading: boolean;
  canManage: boolean;
  canViewSalary: boolean;
  canManageComponents: boolean;
  staffMemberId: string;
  contracts?: Array<{ id: string; contractNumber: string }>;
  onRegisterRate: (data: RegisterCompensationRequestDto) => Promise<void>;
  onCreateComponent: (data: CreateCompensationComponentRequestDto) => Promise<void>;
  onUpdateComponent?: (id: string, data: UpdateCompensationComponentRequestDto) => Promise<void>;
  onReviseComponent?: (id: string, data: ReviseCompensationComponentRequestDto) => Promise<void>;
  onCancelComponent: (id: string, reason: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export const CompensationTab: React.FC<CompensationTabProps> = ({
  summary,
  componentsSummary,
  isLoading,
  canManage,
  canViewSalary,
  canManageComponents,
  staffMemberId,
  contracts = [],
  onRegisterRate,
  onCreateComponent,
  onUpdateComponent,
  onReviseComponent,
  onCancelComponent,
  onRefresh,
}) => {
  const { t } = useI18n();

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isCreateComponentOpen, setIsCreateComponentOpen] = useState(false);
  const [componentModalMode, setComponentModalMode] =
    useState<CompensationComponentModalMode>("create");
  const [selectedComponent, setSelectedComponent] = useState<CompensationComponent | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Cancellation dialog state
  const [cancellingComponent, setCancellingComponent] = useState<CompensationComponent | null>(
    null,
  );
  const [cancellationReason, setCancellationReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-xl bg-nx-raised" />
        <Skeleton className="h-32 w-full rounded-xl bg-nx-raised" />
        <Skeleton className="h-64 w-full rounded-xl bg-nx-raised" />
      </div>
    );
  }

  const activeRate = summary?.activeRate;
  const history = summary?.history || [];
  const source = summary?.source || "None";
  const components = componentsSummary?.items || [];

  const handleRegisterSubmit = async (data: RegisterCompensationRequestDto) => {
    setIsSubmitting(true);
    try {
      await onRegisterRate(data);
      await onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateComponentSubmit = async (data: CreateCompensationComponentRequestDto) => {
    setIsSubmitting(true);
    try {
      await onCreateComponent(data);
      await onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateComponentSubmit = async (
    componentId: string,
    data: UpdateCompensationComponentRequestDto,
  ) => {
    if (!onUpdateComponent) return;
    setIsSubmitting(true);
    try {
      await onUpdateComponent(componentId, data);
      await onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReviseComponentSubmit = async (
    componentId: string,
    data: ReviseCompensationComponentRequestDto,
  ) => {
    if (!onReviseComponent) return;
    setIsSubmitting(true);
    try {
      await onReviseComponent(componentId, data);
      await onRefresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const localizeWageBasis = (basis?: string | null) => {
    switch (basis) {
      case "Monthly":
        return t("staffMember.compensation.basisMonthly") || "Monthly";
      case "Daily":
        return t("staffMember.compensation.basisDaily") || "Daily";
      case "Hourly":
        return t("staffMember.compensation.basisHourly") || "Hourly";
      default:
        return basis || t("staffMember.compensation.basisMonthly") || "Monthly";
    }
  };

  const localizeComponentCategory = (category?: string | null) => {
    switch (category) {
      case "Allowance":
        return t("staffMember.components.catAllowance") || "Allowance";
      case "Bonus":
        return t("staffMember.components.catBonus") || "Bonus";
      case "Commission":
        return t("staffMember.components.catCommission") || "Commission";
      case "Deduction":
        return t("staffMember.components.catDeduction") || "Deduction";
      default:
        return category || "—";
    }
  };

  const restrictedLabel =
    t("staffMember.compensation.confidentialRestricted") || "Restricted (Confidential)";

  const handleConfirmCancel = async () => {
    if (!cancellingComponent) return;
    if (!cancellationReason.trim()) {
      setCancelError(
        t("staffMember.components.errorCancelReasonRequired") || "Cancellation reason is required.",
      );
      return;
    }

    setIsSubmitting(true);
    setCancelError(null);
    try {
      await onCancelComponent(cancellingComponent.id, cancellationReason.trim());
      setCancellingComponent(null);
      setCancellationReason("");
      await onRefresh();
    } catch (err: unknown) {
      setCancelError(err instanceof Error ? err.message : "Failed to cancel component.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Active Compensation Baseline Overview Card ── */}
      <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Banknote className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-nx-ink">
                  {t("staffMember.compensation.activeTitle") || "Current Remuneration Baseline"}
                </h3>
                {source === "CompensationRecord" && (
                  <Badge className="border-primary/20 bg-primary/10 text-primary text-xs">
                    <ShieldCheck className="me-1 h-3 w-3" />
                    {t("staffMember.compensation.badgeAuthoritative") || "Authoritative Record"}
                  </Badge>
                )}
                {source === "EmploymentContractBaseline" && (
                  <Badge className="border-info/20 bg-info/10 text-info text-xs">
                    <FileText className="me-1 h-3 w-3" />
                    {t("staffMember.compensation.badgeContractBaseline") ||
                      "Signed Contract Baseline"}
                  </Badge>
                )}
                {source === "None" && (
                  <Badge className="border-warning/20 bg-warning/10 text-warning text-xs">
                    <AlertTriangle className="me-1 h-3 w-3" />
                    {t("staffMember.compensation.badgeUnassigned") || "Unassigned"}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-nx-ink-3">
                {source === "CompensationRecord"
                  ? t("staffMember.compensation.provenanceRecordDesc") ||
                    "Effective operational rate with historical audit ledger."
                  : source === "EmploymentContractBaseline"
                    ? t("staffMember.compensation.provenanceContractDesc") ||
                      "Derived directly from signed active employment contract terms."
                    : t("staffMember.compensation.provenanceNoneDesc") ||
                      "No contract baseline or compensation record on file."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            {canManage && (
              <Button
                size="sm"
                onClick={() => setIsRegisterModalOpen(true)}
                className="font-medium"
              >
                <Plus className="me-1.5 h-4 w-4" />
                {t("staffMember.compensation.actionRegister") || "Register Rate"}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-nx-line bg-nx-raised p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.compensation.baseRateLabel") || "Base Rate"}
            </span>
            <div className="mt-1 flex items-baseline gap-2" dir="ltr">
              {canViewSalary ? (
                activeRate?.baseRate != null ? (
                  <>
                    <span className="font-mono text-2xl font-bold text-nx-ink">
                      {activeRate.baseRate.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-sm font-semibold text-nx-ink-2">
                      {activeRate.currency}
                    </span>
                  </>
                ) : (
                  <span className="text-sm italic text-nx-ink-3">
                    {t("staffMember.compensation.noRateAssigned") || "None specified"}
                  </span>
                )
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-nx-ink-3">
                  <Lock className="h-4 w-4 text-warning" />
                  <span>{restrictedLabel}</span>
                </div>
              )}
            </div>
            <p className="mt-1 text-xs text-nx-ink-3">
              {t("staffMember.compensation.perWageBasis") || "Paid on basis:"}{" "}
              <strong className="text-nx-ink-2">{localizeWageBasis(activeRate?.wageBasis)}</strong>
            </p>
          </div>

          <div className="rounded-lg border border-nx-line bg-nx-raised p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.compensation.effectiveInterval") || "Effective Interval"}
            </span>
            <div className="mt-1 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-nx-ink-3 shrink-0" />
              <span className="font-mono text-sm font-semibold text-nx-ink">
                {activeRate?.effectiveFrom || "-"}
              </span>
              <span className="text-nx-ink-3">→</span>
              <span className="font-mono text-sm font-semibold text-nx-ink">
                {activeRate?.effectiveTo || t("staffMember.compensation.ongoing") || "Ongoing"}
              </span>
            </div>
            <p className="mt-1 text-xs text-nx-ink-3">
              {activeRate?.isOngoing
                ? t("staffMember.compensation.ongoingDesc") ||
                  "Active continuous rate until amended"
                : t("staffMember.compensation.fixedTermDesc") || "Terminates on scheduled date"}
            </p>
          </div>

          <div className="rounded-lg border border-nx-line bg-nx-raised p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-nx-ink-3">
              {t("staffMember.compensation.reasonOrContract") || "Reason / Contract Reference"}
            </span>
            <div className="mt-1 text-sm font-medium text-nx-ink line-clamp-1">
              {activeRate?.changeReason || activeRate?.sourceContractNumber || "-"}
            </div>
            <p className="mt-1 text-xs text-nx-ink-3 line-clamp-1">
              {activeRate?.notes || t("staffMember.compensation.noAdditionalNotes") || "No remarks"}
            </p>
          </div>
        </div>
      </Card>

      {/* ── 2. Allowances, Bonuses, Commissions & Deductions (Phase 05 Sprint 02) ── */}
      <div className="space-y-4">
        {/* Metric Summary Tiles */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.components.tileAllowances") || "Active Allowances"}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-success/20 bg-success/10 text-success">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-nx-ink" dir="ltr">
              {canViewSalary && componentsSummary?.totalAllowances != null
                ? `+${componentsSummary.totalAllowances.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${componentsSummary.currency}`
                : canViewSalary
                  ? `0.00 ${componentsSummary?.currency || "EGP"}`
                  : restrictedLabel}
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {t("staffMember.components.tileAllowancesDesc") ||
                "Housing, travel, mobile supplements"}
            </p>
          </Card>

          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.components.tileBonuses") || "Bonuses"}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Tag className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-nx-ink" dir="ltr">
              {canViewSalary && componentsSummary?.totalBonuses != null
                ? `+${componentsSummary.totalBonuses.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${componentsSummary.currency}`
                : canViewSalary
                  ? `0.00 ${componentsSummary?.currency || "EGP"}`
                  : restrictedLabel}
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {t("staffMember.components.tileBonusesDesc") || "Performance and exceptional awards"}
            </p>
          </Card>

          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.components.tileCommissions") || "Commissions"}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-info/20 bg-info/10 text-info">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-nx-ink" dir="ltr">
              {canViewSalary && componentsSummary?.totalCommissions != null
                ? `+${componentsSummary.totalCommissions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${componentsSummary.currency}`
                : canViewSalary
                  ? `0.00 ${componentsSummary?.currency || "EGP"}`
                  : restrictedLabel}
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {t("staffMember.components.tileCommissionsDesc") || "Sales and milestone KPI shares"}
            </p>
          </Card>

          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.components.tileDeductions") || "Recorded Deductions"}
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-destructive/20 bg-destructive/10 text-destructive">
                <ArrowDownRight className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-2 font-mono text-xl font-bold text-destructive" dir="ltr">
              {canViewSalary && componentsSummary?.totalDeductions != null
                ? `-${componentsSummary.totalDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${componentsSummary.currency}`
                : canViewSalary
                  ? `0.00 ${componentsSummary?.currency || "EGP"}`
                  : restrictedLabel}
            </div>
            <p className="mt-1 text-[11px] text-nx-ink-3">
              {t("staffMember.components.tileDeductionsDesc") ||
                "Administrative advances & recoveries"}
            </p>
          </Card>
        </div>

        {/* Components Table Card */}
        <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
          <div className="flex items-center justify-between pb-3 border-b border-nx-line">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-nx-ink-3" />
              <div>
                <h4 className="text-sm font-semibold text-nx-ink">
                  {t("staffMember.components.sectionTitle") ||
                    "Remuneration Components & Deductions"}
                </h4>
                <p className="text-xs text-nx-ink-3">
                  {t("staffMember.components.sectionSubtitle") ||
                    "Explicit administrative line items. Does not automate attendance or statutory payroll tax."}
                </p>
              </div>
            </div>
            {canManageComponents && (
              <Button
                size="sm"
                onClick={() => {
                  setComponentModalMode("create");
                  setSelectedComponent(null);
                  setIsCreateComponentOpen(true);
                }}
                className="font-medium"
              >
                <Plus className="me-1.5 h-4 w-4" />
                {t("staffMember.components.actionAdd") || "Add Component"}
              </Button>
            )}
          </div>

          {components.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center text-nx-ink-3">
              <Layers className="mb-2 h-8 w-8 text-nx-ink-3" />
              <p className="text-sm font-medium">
                {t("staffMember.components.emptyComponents") ||
                  "No allowances, bonuses, or deductions assigned."}
              </p>
              <p className="mt-1 text-xs text-nx-ink-3">
                {t("staffMember.components.emptyComponentsDesc") ||
                  "Click Add Component to register a recurring or one-time line item."}
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <TanStackCrudTable<CompensationComponent>
                tableId="hrms.staff.components"
                data={components}
                columns={
                  [
                    {
                      key: "title",
                      label: t("staffMember.components.colTitle") || "Component",
                      render: (_v, comp) => (
                        <div>
                          <div className="font-semibold text-nx-ink">{comp.title}</div>
                          {comp.code && (
                            <span className="font-mono text-[10px] text-nx-ink-3" dir="ltr">
                              {comp.code}
                            </span>
                          )}
                        </div>
                      ),
                    },
                    {
                      key: "category",
                      label: t("staffMember.components.colCategory") || "Category",
                      render: (_v, comp) => (
                        <Badge
                          className={
                            comp.category === "Allowance"
                              ? "border-success/20 bg-success/10 text-success text-[10px]"
                              : comp.category === "Bonus"
                                ? "border-primary/20 bg-primary/10 text-primary text-[10px]"
                                : comp.category === "Commission"
                                  ? "border-info/20 bg-info/10 text-info text-[10px]"
                                  : "border-destructive/20 bg-destructive/10 text-destructive text-[10px]"
                          }
                        >
                          {localizeComponentCategory(comp.category)}
                        </Badge>
                      ),
                    },
                    {
                      key: "isRecurring",
                      label: t("staffMember.components.colFrequency") || "Recurrence",
                      render: (_v, comp) => (
                        <span className="text-nx-ink-2">
                          {comp.isRecurring
                            ? t("staffMember.components.freqRecurringShort") || "Monthly Recurring"
                            : t("staffMember.components.freqOneTimeShort") || "One-Time"}
                        </span>
                      ),
                    },
                    {
                      key: "amount",
                      label: t("staffMember.components.colAmount") || "Amount",
                      render: (_v, comp) => {
                        const isDeduction = comp.category === "Deduction";
                        if (!canViewSalary) {
                          return (
                            <span className="flex items-center gap-1 text-nx-ink-3">
                              <Lock className="h-3 w-3 text-warning" />
                              <span>{restrictedLabel}</span>
                            </span>
                          );
                        }
                        if (comp.amount == null) return "-";
                        return (
                          <span
                            dir="ltr"
                            className={`inline-block font-mono font-bold ${
                              isDeduction ? "text-destructive" : "text-nx-ink"
                            }`}
                          >
                            {isDeduction ? "-" : "+"}
                            {comp.amount.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })}{" "}
                            {comp.currency}
                          </span>
                        );
                      },
                    },
                    {
                      key: "effectiveFrom",
                      label: t("staffMember.components.colEffective") || "Effective Window",
                      render: (_v, comp) => (
                        <span
                          dir="ltr"
                          className="inline-block font-mono text-[11px] text-nx-ink-2"
                        >
                          {comp.effectiveFrom} →{" "}
                          {comp.effectiveTo || t("staffMember.compensation.ongoing") || "Ongoing"}
                        </span>
                      ),
                    },
                    {
                      key: "status",
                      label: t("staffMember.components.colStatus") || "Status",
                      render: (_v, comp) => (
                        <CellStatusDot
                          label={
                            comp.isActive
                              ? t("staffMember.components.statusActive") || "Active"
                              : comp.isCancelled
                                ? t("staffMember.components.statusCancelled") || "Cancelled"
                                : t("staffMember.components.statusInactive") || "Inactive"
                          }
                          tone={comp.isActive ? "success" : comp.isCancelled ? "danger" : "neutral"}
                        />
                      ),
                    },
                  ] satisfies DataGridColumn<CompensationComponent>[]
                }
                hideToolbar
                hidePagination
                enableResponsiveColumns
                stickyActions={canManageComponents}
                renderRowActionButtons={
                  canManageComponents
                    ? (comp) =>
                        comp.isActive ? (
                          <div className="flex items-center justify-end gap-1">
                            {onUpdateComponent && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedComponent(comp);
                                  setComponentModalMode("edit");
                                  setIsCreateComponentOpen(true);
                                }}
                                className="text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink h-7 px-2 text-xs"
                              >
                                <Edit3 className="me-1 h-3 w-3" />
                                {t("staffMember.components.actionEdit") || "Edit"}
                              </Button>
                            )}
                            {onReviseComponent && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedComponent(comp);
                                  setComponentModalMode("revise");
                                  setIsCreateComponentOpen(true);
                                }}
                                className="text-primary hover:bg-primary/10 hover:text-primary h-7 px-2 text-xs"
                              >
                                <History className="me-1 h-3 w-3" />
                                {t("staffMember.components.actionRevise") || "Revise"}
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setCancellingComponent(comp);
                                setCancellationReason("");
                                setCancelError(null);
                              }}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 px-2 text-xs"
                            >
                              {t("staffMember.components.actionCancel") || "Cancel"}
                            </Button>
                          </div>
                        ) : null
                    : undefined
                }
              />
            </div>
          )}
        </Card>
      </div>

      {/* ── 3. Historical Salary & Compensation Ledger ── */}
      <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
        <div className="flex items-center justify-between pb-3 border-b border-nx-line">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-nx-ink-3" />
            <h4 className="text-sm font-semibold text-nx-ink">
              {t("staffMember.compensation.historyTitle") || "Salary History & Adjustment Ledger"}
            </h4>
          </div>
          <span className="text-xs text-nx-ink-3">
            {history.length} {t("staffMember.compensation.recordsCount") || "records"}
          </span>
        </div>

        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-nx-ink-3">
            <Banknote className="mb-2 h-8 w-8 text-nx-ink-3" />
            <p className="text-sm font-medium">
              {t("staffMember.compensation.emptyHistory") ||
                "No recorded compensation adjustments on file."}
            </p>
            <p className="mt-1 text-xs text-nx-ink-3">
              {source === "EmploymentContractBaseline"
                ? t("staffMember.compensation.emptyContractNotice") ||
                  "Currently operating under contractual baseline. Registering a compensation rate creates an immutable adjustment record."
                : t("staffMember.compensation.emptyGenericNotice") ||
                  "Use the Register Rate action to record a remuneration change."}
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <TanStackCrudTable<CompensationRecord>
              tableId="hrms.staff.comp-history"
              data={history}
              columns={
                [
                  {
                    key: "effectiveFrom",
                    label: t("staffMember.compensation.tableColEffective") || "Effective Window",
                    render: (_v, record) => (
                      <span dir="ltr" className="inline-block font-mono font-medium text-nx-ink">
                        {record.effectiveFrom} →{" "}
                        {record.effectiveTo || t("staffMember.compensation.ongoing") || "Ongoing"}
                      </span>
                    ),
                  },
                  {
                    key: "wageBasis",
                    label: t("staffMember.compensation.tableColBasis") || "Basis",
                    render: (_v, record) => (
                      <span className="text-nx-ink-2">{localizeWageBasis(record.wageBasis)}</span>
                    ),
                  },
                  {
                    key: "baseRate",
                    label: t("staffMember.compensation.tableColRate") || "Base Rate",
                    render: (_v, record) =>
                      canViewSalary ? (
                        record.baseRate != null ? (
                          <span dir="ltr" className="inline-block font-mono font-bold text-nx-ink">
                            {`${record.baseRate.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                            })} ${record.currency}`}
                          </span>
                        ) : (
                          "-"
                        )
                      ) : (
                        <span className="flex items-center gap-1 text-nx-ink-3">
                          <Lock className="h-3 w-3 text-warning" />
                          <span>{restrictedLabel}</span>
                        </span>
                      ),
                  },
                  {
                    key: "sourceContractNumber",
                    label: t("staffMember.compensation.tableColContract") || "Contract",
                    hideOnMobile: true,
                    render: (_v, record) => (
                      <span className="text-nx-ink-2">{record.sourceContractNumber || "-"}</span>
                    ),
                  },
                  {
                    key: "changeReason",
                    label: t("staffMember.compensation.tableColReason") || "Change Reason",
                    hideOnMobile: true,
                    render: (_v, record) => (
                      <span className="text-nx-ink-2">{record.changeReason || "-"}</span>
                    ),
                  },
                  {
                    key: "isActive",
                    label: t("staffMember.compensation.tableColStatus") || "Status",
                    align: "end",
                    render: (_v, record) => (
                      <CellStatusDot
                        label={
                          record.isActive
                            ? t("staffMember.compensation.activeStatus") || "Active"
                            : t("staffMember.compensation.historicStatus") || "Superseded"
                        }
                        tone={record.isActive ? "success" : "neutral"}
                      />
                    ),
                  },
                ] satisfies DataGridColumn<CompensationRecord>[]
              }
              hideToolbar
              hidePagination
              enableResponsiveColumns
            />
          </div>
        )}
      </Card>

      {/* ── Modals ── */}
      <RegisterCompensationModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        staffMemberId={staffMemberId}
        contracts={contracts}
        onSubmit={handleRegisterSubmit}
        isLoading={isSubmitting}
      />

      <CreateCompensationComponentModal
        isOpen={isCreateComponentOpen}
        onClose={() => {
          setIsCreateComponentOpen(false);
          setSelectedComponent(null);
          setComponentModalMode("create");
        }}
        staffMemberId={staffMemberId}
        mode={componentModalMode}
        initialComponent={selectedComponent}
        onSubmit={handleCreateComponentSubmit}
        onUpdate={onUpdateComponent ? handleUpdateComponentSubmit : undefined}
        onRevise={onReviseComponent ? handleReviseComponentSubmit : undefined}
        onSwitchToRevise={onReviseComponent ? () => setComponentModalMode("revise") : undefined}
        isLoading={isSubmitting}
      />

      {/* Cancellation Dialog */}
      <Dialog
        open={Boolean(cancellingComponent)}
        onOpenChange={(open) => !open && setCancellingComponent(null)}
      >
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-nx-ink">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              {t("staffMember.components.cancelDialogTitle") || "Cancel Compensation Component"}
            </DialogTitle>
          </DialogHeader>

          {cancelError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-2.5 text-xs text-destructive">
              {cancelError}
            </div>
          )}

          <div className="space-y-3 py-2 text-xs">
            <p className="text-nx-ink-2">
              {t("staffMember.components.cancelDialogPrompt") ||
                "Are you sure you want to cancel this component?"}
              <strong className="block mt-1 text-nx-ink font-semibold">
                {cancellingComponent?.title} (
                {localizeComponentCategory(cancellingComponent?.category)})
              </strong>
            </p>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-nx-ink-2">
                {t("staffMember.components.cancelReasonLabel") || "Reason for Cancellation"} *
              </Label>
              <Input
                type="text"
                value={cancellationReason}
                onChange={(e) => setCancellationReason(e.target.value)}
                placeholder={
                  t("staffMember.components.cancelReasonPlaceholder") ||
                  "e.g., Early repayment, agreement amended"
                }
                maxLength={500}
                className="border-nx-line bg-nx-ground text-nx-ink text-xs"
                required
              />
            </div>
          </div>

          <DialogFooter className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCancellingComponent(null)}
              disabled={isSubmitting}
              className="border-nx-line text-nx-ink"
            >
              {t("common.cancel") || "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmCancel}
              disabled={isSubmitting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {isSubmitting
                ? t("common.saving") || "Cancelling..."
                : t("staffMember.components.confirmCancel") || "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
