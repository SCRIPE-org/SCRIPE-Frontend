"use client";

import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import {
  CellStatusDot,
  TanStackCrudTable,
  type DataGridColumn,
} from "@core/crud";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import type { LeaveBalance } from "../../domain/entities/LeaveBalance";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { PublicHoliday } from "../../domain/entities/PublicHoliday";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";
import type {
  LeaveBalanceSummaryItem,
  UpcomingApprovedLeaveItem,
} from "../../data/models/LeaveReportModels";
import { useLeaveManagementViewModel } from "../viewmodels/useLeaveManagementViewModel";
import { AdjustBalanceModal } from "../components/AdjustBalanceModal";
import { OpeningBalanceModal } from "../components/OpeningBalanceModal";
import { CalculateEntitlementModal } from "../components/CalculateEntitlementModal";
import { LeaveTypeModal } from "../components/LeaveTypeModal";
import { PublicHolidayModal } from "../components/PublicHolidayModal";
import { SubmitLeaveRequestModal } from "../components/SubmitLeaveRequestModal";
import { LeaveDecisionModal } from "../components/LeaveDecisionModal";
import { CarryoverModal } from "../components/CarryoverModal";
import { LeaveSettlementModal } from "../components/LeaveSettlementModal";

type UpcomingRow = UpcomingApprovedLeaveItem & { id: string };
type BalanceSummaryAuditRow = LeaveBalanceSummaryItem & { id: string };

export function LeaveManagementView() {
  const { t, language } = useI18n();
  const vm = useLeaveManagementViewModel();
  const canAdjustBalance = usePermission(HRMS_PERMISSIONS.LEAVE_BALANCE_ADJUST);
  const canSubmitRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_CREATE);
  const canApproveRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_APPROVE);
  const canRejectRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_REJECT);
  const canCancelRequest = usePermission(HRMS_PERMISSIONS.LEAVE_REQUEST_CANCEL);
  const canManageLeaveTypes = usePermission(HRMS_PERMISSIONS.LEAVE_TYPE_MANAGE);
  const canManageHolidays = usePermission(HRMS_PERMISSIONS.PUBLIC_HOLIDAY_MANAGE);

  const upcomingRows = useMemo<UpcomingRow[]>(
    () => vm.upcomingLeaves.map((item) => ({ ...item, id: item.leaveRequestId })),
    [vm.upcomingLeaves]
  );

  const summaryAuditRows = useMemo<BalanceSummaryAuditRow[]>(
    () =>
      (vm.summaryReport?.items ?? []).map((item) => ({
        ...item,
        id: item.staffMemberId,
      })),
    [vm.summaryReport?.items]
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 bg-nx-ground min-h-screen text-nx-ink">
      {/* ── Top Header Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-nx-ink">
            {t("leaves.title")}
          </h1>
          <p className="text-xs sm:text-sm text-nx-ink-3">
            {t("leaves.subtitle")}
          </p>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Year Selector (for Balances, Holidays, and Reports) */}
          {(vm.activeTab === "balances" || vm.activeTab === "holidays" || vm.activeTab === "reports") && (
            <div className="flex items-center gap-1.5 rounded-lg border border-nx-line bg-nx-surface px-2.5 py-1">
              <span className="text-xs text-nx-ink-3">{t("leaves.year")}:</span>
              <Select
                value={vm.selectedYear.toString()}
                onValueChange={(val) => vm.setSelectedYear(parseInt(val, 10))}
              >
                <SelectTrigger className="h-6 w-20 border-0 bg-transparent px-1 text-xs font-mono font-bold text-nx-ink shadow-none focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {[2024, 2025, 2026, 2027, 2028].map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {vm.activeTab === "reports" && canAdjustBalance && (
            <Button
              size="sm"
              onClick={() => vm.setCarryoverModalOpen(true)}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              {t("leaves.actions.executeCarryover")}
            </Button>
          )}

          {vm.activeTab === "requests" && canSubmitRequest && (
            <Button
              size="sm"
              onClick={() => vm.setSubmitRequestModalOpen(true)}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              + {t("leaves.actions.submitRequest")}
            </Button>
          )}

          {vm.activeTab === "types" && canManageLeaveTypes && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={vm.seedDefaultTypes}
                disabled={vm.isSeedingDefaults}
                className="border-nx-line text-xs text-nx-ink hover:bg-nx-raised"
              >
                {vm.isSeedingDefaults ? t("common.loading") : t("leaves.actions.seedDefaults")}
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  vm.setEditingLeaveType(null);
                  vm.setLeaveTypeModalOpen(true);
                }}
                className="bg-primary text-nx-on-fill text-xs font-medium hover:bg-primary/90"
              >
                + {t("leaves.actions.newLeaveType")}
              </Button>
            </>
          )}

          {vm.activeTab === "holidays" && canManageHolidays && (
            <Button
              size="sm"
              onClick={() => {
                vm.setEditingHoliday(null);
                vm.setHolidayModalOpen(true);
              }}
              className="bg-primary text-nx-on-fill text-xs font-medium hover:bg-primary/90"
            >
              + {t("leaves.actions.newHoliday")}
            </Button>
          )}
        </div>
      </div>

      {/* ── Submodule Navigation Tabs ──────────────────────────────── */}
      <div className="flex border-b border-nx-line gap-2 pb-px overflow-x-auto">
        <Button
          variant={vm.activeTab === "balances" ? "default" : "outline"}
          size="sm"
          onClick={() => vm.setActiveTab("balances")}
          className={
            vm.activeTab === "balances"
              ? "bg-nx-raised text-nx-ink border-primary font-semibold text-xs"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink text-xs"
          }
        >
          {t("leaves.tabs.balances")}
        </Button>
        <Button
          variant={vm.activeTab === "requests" ? "default" : "outline"}
          size="sm"
          onClick={() => vm.setActiveTab("requests")}
          className={
            vm.activeTab === "requests"
              ? "bg-nx-raised text-nx-ink border-primary font-semibold text-xs"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink text-xs"
          }
        >
          {t("leaves.tabs.requests")}
        </Button>
        <Button
          variant={vm.activeTab === "types" ? "default" : "outline"}
          size="sm"
          onClick={() => vm.setActiveTab("types")}
          className={
            vm.activeTab === "types"
              ? "bg-nx-raised text-nx-ink border-primary font-semibold text-xs"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink text-xs"
          }
        >
          {t("leaves.tabs.types")}
        </Button>
        <Button
          variant={vm.activeTab === "holidays" ? "default" : "outline"}
          size="sm"
          onClick={() => vm.setActiveTab("holidays")}
          className={
            vm.activeTab === "holidays"
              ? "bg-nx-raised text-nx-ink border-primary font-semibold text-xs"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink text-xs"
          }
        >
          {t("leaves.tabs.holidays")}
        </Button>
        <Button
          variant={vm.activeTab === "reports" ? "default" : "outline"}
          size="sm"
          onClick={() => vm.setActiveTab("reports")}
          className={
            vm.activeTab === "reports"
              ? "bg-nx-raised text-nx-ink border-primary font-semibold text-xs"
              : "border-transparent text-nx-ink-3 hover:text-nx-ink text-xs"
          }
        >
          {t("leaves.tabs.reports")}
        </Button>
      </div>

      {/* ── TAB 1: Annual Leave Balances ──────────────────────────── */}
      {vm.activeTab === "balances" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-full sm:max-w-xs">
              <Input
                value={vm.searchTerm}
                onChange={(e) => vm.setSearchTerm(e.target.value)}
                placeholder={t("leaves.actions.searchPlaceholder")}
                className="border-nx-line bg-nx-surface text-nx-ink text-xs"
              />
            </div>
          </div>

          <TanStackCrudTable<LeaveBalance>
            tableId="hrms.leaves.balances"
            data={vm.balances}
            columns={
              [
                {
                  key: "staffFullName",
                  label: t("leaves.balances.columns.employee"),
                  render: (_v, item) => (
                    <div>
                      <div className="font-medium text-nx-ink">{item.staffFullName}</div>
                      <div className="font-mono text-[11px] text-primary" dir="ltr">
                        {item.employeeCode}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "departmentName",
                  label: t("leaves.balances.columns.department"),
                  hideOnMobile: true,
                  render: (_v, item) => (
                    <span className="text-nx-ink-2">{item.departmentName || "—"}</span>
                  ),
                },
                {
                  key: "entitledDays",
                  label: t("leaves.balances.columns.entitled"),
                  align: "center",
                  render: (_v, item) => (
                    <span className="font-mono font-medium text-nx-ink">
                      {item.entitledDays}
                    </span>
                  ),
                },
                {
                  key: "openingBalanceDays",
                  label: t("leaves.balances.columns.opening"),
                  align: "center",
                  hideOnMobile: true,
                  render: (_v, item) => (
                    <span className="font-mono text-nx-ink-2">
                      {item.openingBalanceDays}
                    </span>
                  ),
                },
                {
                  key: "carriedOverDays",
                  label: t("leaves.balances.columns.carriedOver"),
                  align: "center",
                  hideOnMobile: true,
                  render: (_v, item) => (
                    <span className="font-mono text-nx-ink-2">{item.carriedOverDays}</span>
                  ),
                },
                {
                  key: "adjustedDays",
                  label: t("leaves.balances.columns.adjusted"),
                  align: "center",
                  hideOnMobile: true,
                  render: (_v, item) =>
                    item.adjustedDays !== 0 ? (
                      <span
                        className={`font-mono ${
                          item.adjustedDays > 0 ? "text-success" : "text-destructive"
                        }`}
                      >
                        {item.adjustedDays > 0
                          ? `+${item.adjustedDays}`
                          : item.adjustedDays}
                      </span>
                    ) : (
                      <span className="font-mono text-nx-ink-2">0</span>
                    ),
                },
                {
                  key: "usedDays",
                  label: t("leaves.balances.columns.used"),
                  align: "center",
                  render: (_v, item) => (
                    <span className="font-mono text-destructive">{item.usedDays}</span>
                  ),
                },
                {
                  key: "remainingDays",
                  label: t("leaves.balances.columns.remaining"),
                  align: "center",
                  render: (_v, item) => (
                    <span className="font-mono font-bold text-primary text-sm">
                      {item.remainingDays}
                    </span>
                  ),
                },
                {
                  key: "requiresReview",
                  label: t("leaves.balances.columns.status"),
                  render: (_v, item) => (
                    <CellStatusDot
                      label={
                        item.requiresReview
                          ? t("leaves.balances.status.requiresReview")
                          : t("leaves.balances.status.standard")
                      }
                      tone={item.requiresReview ? "warning" : "success"}
                    />
                  ),
                },
              ] satisfies DataGridColumn<LeaveBalance>[]
            }
            loading={vm.isBalancesLoading}
            hideToolbar
            page={vm.balancesPagination.page}
            pageSize={vm.balancesPagination.pageSize}
            totalCount={vm.balancesPagination.totalCount}
            onPageChange={vm.setPage}
            enableResponsiveColumns
            stickyActions={canAdjustBalance}
            emptyMessage={t("leaves.balances.empty")}
            renderRowActionButtons={
              canAdjustBalance
                ? (item) => (
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => vm.setEntitlementModalStaff(item)}
                        className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                      >
                        {t("leaves.actions.calculateEntitlement")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => vm.setAdjustModalStaff(item)}
                        className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                      >
                        {t("leaves.actions.adjustBalance")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => vm.setOpeningModalStaff(item)}
                        className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                      >
                        {t("leaves.actions.setOpening")}
                      </Button>
                    </div>
                  )
                : undefined
            }
          />
        </div>
      )}

      {/* ── TAB 2: Leave Requests ──────────────────────────────────── */}
      {vm.activeTab === "requests" && (
        <div className="space-y-4">
          {/* Requests Filter Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={vm.requestStatusFilter || "__all__"}
              onValueChange={(val) => vm.setRequestStatusFilter(val === "__all__" ? "" : val)}
            >
              <SelectTrigger className="h-8 w-44 border-nx-line bg-nx-surface text-xs text-nx-ink">
                <SelectValue placeholder={t("leaves.actions.allStatuses")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="__all__">{t("leaves.actions.allStatuses")}</SelectItem>
                <SelectItem value="Pending">{t("leaves.requests.status.pending")}</SelectItem>
                <SelectItem value="Approved">{t("leaves.requests.status.approved")}</SelectItem>
                <SelectItem value="Rejected">{t("leaves.requests.status.rejected")}</SelectItem>
                <SelectItem value="Cancelled">{t("leaves.requests.status.cancelled")}</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={vm.requestLeaveTypeFilter || "__all__"}
              onValueChange={(val) => vm.setRequestLeaveTypeFilter(val === "__all__" ? "" : val)}
            >
              <SelectTrigger className="h-8 w-52 border-nx-line bg-nx-surface text-xs text-nx-ink">
                <SelectValue placeholder={t("leaves.actions.allLeaveTypes")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="__all__">{t("leaves.actions.allLeaveTypes")}</SelectItem>
                {vm.leaveTypes.map((lt: LeaveType) => (
                  <SelectItem key={lt.id} value={lt.id}>
                    {language === "ar" ? lt.nameAr || lt.nameEn : lt.nameEn} ({lt.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <TanStackCrudTable<LeaveRequest>
            tableId="hrms.leaves.requests"
            data={vm.requests}
            columns={
              [
                {
                  key: "staffFullName",
                  label: t("leaves.requests.columns.employee"),
                  render: (_v, item) => (
                    <div>
                      <div className="font-medium text-nx-ink">{item.staffFullName}</div>
                      <div className="font-mono text-[11px] text-primary" dir="ltr">
                        {item.employeeCode}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "leaveType",
                  label: t("leaves.requests.columns.leaveType"),
                  render: (_v, item) => (
                    <div>
                      <div className="font-medium text-nx-ink">
                        {language === "ar"
                          ? item.leaveTypeNameAr || item.leaveTypeNameEn
                          : item.leaveTypeNameEn}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        {item.deductsFromAnnualBalance && (
                          <Badge className="border-warning/20 bg-warning/10 text-[9px] text-warning">
                            {t("leaves.types.charging.deductsAnnual")}
                          </Badge>
                        )}
                        {item.hasAttachment && (
                          <Badge className="border-info/20 bg-info/10 text-[9px] text-info">
                            📎 {item.attachmentFileName || "Attachment"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "startDate",
                  label: t("leaves.requests.columns.dates"),
                  render: (_v, item) => (
                    <span className="text-nx-ink-2 font-mono" dir="ltr">
                      {item.startDate} → {item.endDate}
                    </span>
                  ),
                },
                {
                  key: "totalDays",
                  label: t("leaves.requests.columns.duration"),
                  align: "center",
                  render: (_v, item) => (
                    <span className="font-mono font-bold text-sm text-nx-ink">
                      {item.totalDays} {t("leaves.common.days")}
                    </span>
                  ),
                },
                {
                  key: "status",
                  label: t("leaves.requests.columns.status"),
                  render: (_v, item) => {
                    const statusMap: Record<
                      string,
                      { label: string; tone: "warning" | "success" | "danger" | "neutral" }
                    > = {
                      Pending: {
                        label: t("leaves.requests.status.pending"),
                        tone: "warning",
                      },
                      Approved: {
                        label: t("leaves.requests.status.approved"),
                        tone: "success",
                      },
                      Rejected: {
                        label: t("leaves.requests.status.rejected"),
                        tone: "danger",
                      },
                      Cancelled: {
                        label: t("leaves.requests.status.cancelled"),
                        tone: "neutral",
                      },
                    };
                    const entry = statusMap[item.status] ?? {
                      label: String(item.status),
                      tone: "neutral" as const,
                    };
                    return <CellStatusDot label={entry.label} tone={entry.tone} />;
                  },
                },
                {
                  key: "reason",
                  label: t("leaves.requests.columns.reason"),
                  hideOnMobile: true,
                  render: (_v, item) => (
                    <div className="max-w-xs text-nx-ink-2">
                      <p className="truncate text-xs">{item.reason}</p>
                      {item.decisionReason && (
                        <p className="text-[10px] text-nx-ink-3 italic mt-0.5">
                          {item.decisionReason}
                        </p>
                      )}
                    </div>
                  ),
                },
              ] satisfies DataGridColumn<LeaveRequest>[]
            }
            loading={vm.isRequestsLoading}
            hideToolbar
            page={vm.requestsPagination.page}
            pageSize={vm.requestsPagination.pageSize}
            totalCount={vm.requestsPagination.totalCount}
            onPageChange={vm.setRequestPage}
            enableResponsiveColumns
            stickyActions={canApproveRequest || canRejectRequest || canCancelRequest}
            emptyMessage={t("leaves.requests.empty")}
            renderRowActionButtons={
              canApproveRequest || canRejectRequest || canCancelRequest
                ? (item) => (
                    <div className="flex items-center justify-end gap-1.5">
                      {canApproveRequest && item.canApprove && (
                        <Button
                          size="sm"
                          onClick={() => vm.openDecisionModal(item, "approve")}
                          className="h-7 text-[11px] bg-primary text-nx-on-fill font-semibold hover:bg-primary/90 px-2.5"
                        >
                          {t("leaves.actions.approve")}
                        </Button>
                      )}
                      {canRejectRequest && item.canReject && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => vm.openDecisionModal(item, "reject")}
                          className="h-7 text-[11px] border-destructive/30 text-destructive hover:bg-destructive/10 px-2"
                        >
                          {t("leaves.actions.reject")}
                        </Button>
                      )}
                      {canCancelRequest && item.canCancel && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => vm.openDecisionModal(item, "cancel")}
                          className="h-7 text-[11px] border-nx-line text-nx-ink-3 hover:bg-nx-raised px-2"
                        >
                          {t("leaves.actions.cancelRequest")}
                        </Button>
                      )}
                    </div>
                  )
                : undefined
            }
          />
        </div>
      )}

      {/* ── TAB 3: Leave Types ─────────────────────────────────────── */}
      {vm.activeTab === "types" && (
        <TanStackCrudTable<LeaveType>
          tableId="hrms.leaves.types"
          data={vm.leaveTypes}
          columns={
            [
              {
                key: "code",
                label: t("leaves.types.columns.code"),
                render: (_v, item) => (
                  <span className="font-mono font-bold text-primary" dir="ltr">
                    {item.code}
                  </span>
                ),
              },
              {
                key: "name",
                label: t("leaves.types.columns.name"),
                render: (_v, item) => (
                  <div>
                    <div className="font-medium text-nx-ink">{item.nameEn}</div>
                    <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
                  </div>
                ),
              },
              {
                key: "category",
                label: t("leaves.types.columns.category"),
                render: (_v, item) => (
                  <Badge className="border-nx-line bg-nx-raised text-[10px] text-nx-ink">
                    {item.category}
                  </Badge>
                ),
              },
              {
                key: "deductsFromAnnualBalance",
                label: t("leaves.types.columns.charging"),
                render: (_v, item) =>
                  item.deductsFromAnnualBalance ? (
                    <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                      {t("leaves.types.charging.deductsAnnual")}
                    </Badge>
                  ) : (
                    <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                      {t("leaves.types.charging.separate")}
                    </Badge>
                  ),
              },
              {
                key: "limits",
                label: t("leaves.types.columns.limits"),
                hideOnMobile: true,
                render: (_v, item) => (
                  <span className="text-nx-ink-2" dir="ltr">
                    {item.maxDaysPerYear > 0 ? `${item.maxDaysPerYear}d/yr` : "∞"} |{" "}
                    {item.maxConsecutiveDays > 0
                      ? `max ${item.maxConsecutiveDays}d`
                      : "∞"}
                  </span>
                ),
              },
              {
                key: "isPaid",
                label: t("leaves.types.columns.paid"),
                render: (_v, item) =>
                  item.isPaid ? (
                    <span className="text-success font-medium">Paid</span>
                  ) : (
                    <span className="text-nx-ink-3 font-medium">Unpaid</span>
                  ),
              },
              {
                key: "isActive",
                label: t("leaves.types.columns.status"),
                render: (_v, item) => (
                  <CellStatusDot
                    label={item.isActive ? t("common.active") : t("common.inactive")}
                    tone={item.isActive ? "success" : "neutral"}
                  />
                ),
              },
            ] satisfies DataGridColumn<LeaveType>[]
          }
          loading={vm.isLeaveTypesLoading}
          hideToolbar
          hidePagination
          enableResponsiveColumns
          stickyActions={canManageLeaveTypes}
          emptyMessage={t("leaves.types.empty")}
          renderRowActionButtons={
            canManageLeaveTypes
              ? (item) => (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      vm.setEditingLeaveType(item);
                      vm.setLeaveTypeModalOpen(true);
                    }}
                    className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                  >
                    {t("common.edit")}
                  </Button>
                )
              : undefined
          }
        />
      )}

      {/* ── TAB 4: Public Holidays ─────────────────────────────────── */}
      {vm.activeTab === "holidays" && (
        <TanStackCrudTable<PublicHoliday>
          tableId="hrms.leaves.holidays"
          data={vm.holidays}
          columns={
            [
              {
                key: "date",
                label: t("leaves.holidays.columns.date"),
                render: (_v, item) => (
                  <span className="font-mono font-medium text-nx-ink" dir="ltr">
                    {item.date}
                  </span>
                ),
              },
              {
                key: "name",
                label: t("leaves.holidays.columns.name"),
                render: (_v, item) => (
                  <div>
                    <div className="font-medium text-nx-ink">{item.nameEn}</div>
                    <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
                  </div>
                ),
              },
              {
                key: "branchId",
                label: t("leaves.holidays.columns.scope"),
                render: (_v, item) => (
                  <span className="text-nx-ink-2">
                    {item.branchId
                      ? `Branch: ${item.branchId}`
                      : t("leaves.holidays.allBranches")}
                  </span>
                ),
              },
              {
                key: "isActive",
                label: t("leaves.holidays.columns.status"),
                render: (_v, item) => (
                  <CellStatusDot
                    label={item.isActive ? t("common.active") : t("common.inactive")}
                    tone={item.isActive ? "success" : "neutral"}
                  />
                ),
              },
            ] satisfies DataGridColumn<PublicHoliday>[]
          }
          loading={vm.isHolidaysLoading}
          hideToolbar
          hidePagination
          enableResponsiveColumns
          stickyActions={canManageHolidays}
          emptyMessage={t("leaves.holidays.empty")}
          renderRowActionButtons={
            canManageHolidays
              ? (item) => (
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        vm.setEditingHoliday(item);
                        vm.setHolidayModalOpen(true);
                      }}
                      className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                    >
                      {t("common.edit")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => vm.deleteHoliday(item.id)}
                      className="h-7 text-[11px] border-destructive/20 text-destructive hover:bg-destructive/10 px-2"
                    >
                      {t("common.delete")}
                    </Button>
                  </div>
                )
              : undefined
          }
        />
      )}

      {/* ── TAB 5: Reports & Analytics ───────────────────────────── */}
      {vm.activeTab === "reports" && (
        <div className="space-y-6">
          {/* Top Metric Cards */}
          {vm.isLoadingSummaryReport ? (
            <div className="p-8 text-center text-xs text-nx-ink-3 animate-pulse">
              {t("common.loading")}
            </div>
          ) : vm.summaryReport ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.staffCount")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
                  {vm.summaryReport.totalStaffCount}
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.entitled")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
                  {vm.summaryReport.totalEntitledDays}
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.used")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-warning">
                  {vm.summaryReport.totalUsedDays}
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.remaining")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-success">
                  {vm.summaryReport.totalRemainingDays}
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.utilization")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-primary">
                  {vm.summaryReport.averageUtilizationRate}%
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.reviewCount")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-destructive">
                  {vm.summaryReport.balancesRequiringReviewCount}
                </p>
              </Card>

              <Card className="border-nx-line bg-nx-surface p-3 text-nx-ink shadow-none">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("leaves.reports.metrics.lowBalance")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-warning">
                  {vm.summaryReport.staffWithLowBalanceCount}
                </p>
              </Card>
            </div>
          ) : null}

          {/* Upcoming Leaves (Attendance Reconciliation Section) */}
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink space-y-3 shadow-none">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-nx-line pb-3">
              <div>
                <h3 className="text-sm font-bold text-nx-ink">
                  {t("leaves.reports.upcomingTitle")}
                </h3>
                <p className="text-xs text-nx-ink-3">
                  {t("leaves.reports.upcomingSubtitle")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-nx-ink-3">{t("leaves.reports.daysAhead")}:</span>
                <Select
                  value={vm.upcomingDaysFilter.toString()}
                  onValueChange={(val) => vm.setUpcomingDaysFilter(parseInt(val, 10))}
                >
                  <SelectTrigger className="h-7 w-28 border-nx-line bg-nx-surface text-xs font-mono font-bold text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {[7, 14, 30, 60, 90].map((d) => (
                      <SelectItem key={d} value={d.toString()}>
                        {d} {t("leaves.balances.days")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <TanStackCrudTable<UpcomingRow>
              tableId="hrms.leaves.upcoming"
              data={upcomingRows}
              columns={
                [
                  {
                    key: "fullName",
                    label: t("leaves.requests.columns.employee"),
                    render: (_v, l) => (
                      <div>
                        <span className="font-semibold text-nx-ink">{l.fullName}</span>
                        <span className="block font-mono text-[10px] text-nx-ink-3" dir="ltr">
                          [{l.employeeCode}]
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "leaveType",
                    label: t("leaves.requests.columns.type"),
                    render: (_v, l) => (
                      <span className="text-nx-ink">
                        {language === "ar"
                          ? l.leaveTypeNameAr || l.leaveTypeNameEn
                          : l.leaveTypeNameEn}
                      </span>
                    ),
                  },
                  {
                    key: "startDate",
                    label: t("leaves.requests.columns.startDate"),
                    render: (_v, l) => (
                      <span className="font-mono text-nx-ink-2" dir="ltr">
                        {l.startDate}
                      </span>
                    ),
                  },
                  {
                    key: "endDate",
                    label: t("leaves.requests.columns.endDate"),
                    render: (_v, l) => (
                      <span className="font-mono text-nx-ink-2" dir="ltr">
                        {l.endDate}
                      </span>
                    ),
                  },
                  {
                    key: "totalDays",
                    label: t("leaves.requests.columns.days"),
                    align: "center",
                    render: (_v, l) => (
                      <span className="font-mono font-bold text-nx-ink">
                        {l.totalDays}
                      </span>
                    ),
                  },
                  {
                    key: "reason",
                    label: t("leaves.requests.columns.reason"),
                    hideOnMobile: true,
                    render: (_v, l) => (
                      <span className="text-nx-ink-3 truncate max-w-xs block">
                        {l.reason}
                      </span>
                    ),
                  },
                ] satisfies DataGridColumn<UpcomingRow>[]
              }
              loading={vm.isLoadingUpcomingLeaves}
              hideToolbar
              hidePagination
              enableResponsiveColumns
              emptyMessage={t("leaves.reports.noUpcoming")}
            />
          </Card>

          {/* Balance Utilization & Reconciliation Audit Table */}
          <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink space-y-3 shadow-none">
            <div className="border-b border-nx-line pb-3">
              <h3 className="text-sm font-bold text-nx-ink">
                {t("leaves.reports.utilizationAuditTitle")}
              </h3>
              <p className="text-xs text-nx-ink-3">
                {t("leaves.reports.utilizationAuditSubtitle")}
              </p>
            </div>

            <TanStackCrudTable<BalanceSummaryAuditRow>
              tableId="hrms.leaves.utilization"
              data={summaryAuditRows}
              columns={
                [
                  {
                    key: "fullName",
                    label: t("leaves.balances.columns.employee"),
                    render: (_v, item) => (
                      <div>
                        <span className="font-semibold text-nx-ink">{item.fullName}</span>
                        <span className="block font-mono text-[10px] text-nx-ink-3" dir="ltr">
                          [{item.employeeCode}]
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "departmentName",
                    label: t("leaves.balances.columns.department"),
                    hideOnMobile: true,
                    render: (_v, item) => (
                      <span className="text-nx-ink-3">{item.departmentName || "—"}</span>
                    ),
                  },
                  {
                    key: "entitledDays",
                    label: t("leaves.balances.columns.entitled"),
                    align: "center",
                    render: (_v, item) => (
                      <span className="font-mono text-nx-ink">{item.entitledDays}</span>
                    ),
                  },
                  {
                    key: "carriedOverDays",
                    label: t("leaves.balances.columns.carriedOver"),
                    align: "center",
                    hideOnMobile: true,
                    render: (_v, item) => (
                      <span className="font-mono text-nx-ink-2">
                        {item.carriedOverDays}
                      </span>
                    ),
                  },
                  {
                    key: "usedDays",
                    label: t("leaves.balances.columns.used"),
                    align: "center",
                    render: (_v, item) => (
                      <span className="font-mono text-warning font-semibold">
                        {item.usedDays}
                      </span>
                    ),
                  },
                  {
                    key: "remainingDays",
                    label: t("leaves.balances.columns.remaining"),
                    align: "center",
                    render: (_v, item) => (
                      <span className="font-mono font-bold text-success">
                        {item.remainingDays}
                      </span>
                    ),
                  },
                  {
                    key: "utilizationRate",
                    label: t("leaves.reports.metrics.utilization"),
                    align: "center",
                    render: (_v, item) => (
                      <span className="rounded bg-nx-raised px-1.5 py-0.5 text-[10px] font-mono text-nx-ink">
                        {item.utilizationRate}%
                      </span>
                    ),
                  },
                  {
                    key: "requiresReview",
                    label: t("leaves.reports.status"),
                    align: "center",
                    render: (_v, item) => (
                      <CellStatusDot
                        label={
                          item.requiresReview
                            ? t("leaves.reports.flagReview")
                            : t("leaves.reports.flagOk")
                        }
                        tone={item.requiresReview ? "warning" : "success"}
                      />
                    ),
                  },
                ] satisfies DataGridColumn<BalanceSummaryAuditRow>[]
              }
              loading={vm.isLoadingSummaryReport}
              hideToolbar
              hidePagination
              enableResponsiveColumns
              stickyActions={canAdjustBalance}
              emptyMessage={t("leaves.balances.noBalances")}
              renderRowActionButtons={
                canAdjustBalance
                  ? (item) => (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          vm.setSettlementModalStaff({
                            staffMemberId: item.staffMemberId,
                            employeeCode: item.employeeCode,
                            fullName: item.fullName,
                            remainingDays: item.remainingDays,
                            year: vm.selectedYear,
                          })
                        }
                        className="border-nx-line text-[11px] text-nx-ink hover:bg-nx-raised px-2 py-0.5 h-6"
                      >
                        {t("leaves.actions.settle")}
                      </Button>
                    )
                  : undefined
              }
            />
          </Card>
        </div>
      )}

      {/* ── MODALS ─────────────────────────────────────────────────── */}
      <SubmitLeaveRequestModal
        isOpen={vm.submitRequestModalOpen}
        onClose={() => vm.setSubmitRequestModalOpen(false)}
        onSubmit={vm.submitLeaveRequest}
        isLoading={vm.isSubmittingRequest}
        leaveTypes={vm.leaveTypes}
        onCalculateWorkingDays={vm.calculateWorkingDays}
      />

      <LeaveDecisionModal
        isOpen={!!vm.decisionModalAction}
        onClose={() => {
          vm.setDecisionModalAction(null);
          vm.setDecisionModalRequest(null);
        }}
        onConfirm={vm.executeDecision}
        isLoading={vm.isExecutingDecision}
        action={vm.decisionModalAction}
        request={vm.decisionModalRequest}
      />

      <AdjustBalanceModal
        staffBalance={vm.adjustModalStaff}
        isOpen={!!vm.adjustModalStaff}
        onClose={() => vm.setAdjustModalStaff(null)}
        onSubmit={vm.adjustBalance}
        isLoading={vm.isAdjusting}
      />

      <OpeningBalanceModal
        staffBalance={vm.openingModalStaff}
        isOpen={!!vm.openingModalStaff}
        onClose={() => vm.setOpeningModalStaff(null)}
        onSubmit={vm.setOpeningBalance}
        isLoading={vm.isSettingOpening}
      />

      <CalculateEntitlementModal
        staffBalance={vm.entitlementModalStaff}
        isOpen={!!vm.entitlementModalStaff}
        onClose={() => vm.setEntitlementModalStaff(null)}
        onSubmit={vm.calculateEntitlement}
        onPreview={vm.previewEntitlement}
        isLoading={vm.isCalculatingEntitlement}
      />

      <LeaveTypeModal
        leaveType={vm.editingLeaveType}
        isOpen={vm.leaveTypeModalOpen}
        onClose={() => {
          vm.setLeaveTypeModalOpen(false);
          vm.setEditingLeaveType(null);
        }}
        onSubmit={vm.saveLeaveType}
        isLoading={vm.isSavingLeaveType}
      />

      <PublicHolidayModal
        holiday={vm.editingHoliday}
        isOpen={vm.holidayModalOpen}
        onClose={() => {
          vm.setHolidayModalOpen(false);
          vm.setEditingHoliday(null);
        }}
        onSubmit={vm.saveHoliday}
        isLoading={vm.isSavingHoliday}
      />

      <CarryoverModal
        isOpen={vm.carryoverModalOpen}
        onClose={() => vm.setCarryoverModalOpen(false)}
        onExecute={vm.executeCarryover}
        isLoading={vm.isExecutingCarryover}
        currentYear={vm.selectedYear}
      />

      <LeaveSettlementModal
        isOpen={!!vm.settlementModalStaff}
        onClose={() => vm.setSettlementModalStaff(null)}
        onRecord={vm.recordSettlement}
        isLoading={vm.isRecordingSettlement}
        staffMember={vm.settlementModalStaff}
      />
    </div>
  );
}
