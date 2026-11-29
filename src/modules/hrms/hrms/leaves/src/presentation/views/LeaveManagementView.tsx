"use client";

import { useI18n } from "@core/providers/i18n-provider";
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

export function LeaveManagementView() {
  const { t } = useI18n();
  const vm = useLeaveManagementViewModel();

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

          {vm.activeTab === "reports" && (
            <Button
              size="sm"
              onClick={() => vm.setCarryoverModalOpen(true)}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              {t("leaves.actions.executeCarryover")}
            </Button>
          )}

          {vm.activeTab === "requests" && (
            <Button
              size="sm"
              onClick={() => vm.setSubmitRequestModalOpen(true)}
              className="bg-primary text-nx-on-fill text-xs font-semibold hover:bg-primary/90"
            >
              + {t("leaves.actions.submitRequest")}
            </Button>
          )}

          {vm.activeTab === "types" && (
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

          {vm.activeTab === "holidays" && (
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

          <Card className="border-nx-line bg-nx-surface p-0 overflow-hidden shadow-none">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                    <th className="p-3 font-semibold">{t("leaves.balances.columns.employee")}</th>
                    <th className="p-3 font-semibold">{t("leaves.balances.columns.department")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.entitled")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.opening")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.carriedOver")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.adjusted")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.used")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.balances.columns.remaining")}</th>
                    <th className="p-3 font-semibold">{t("leaves.balances.columns.status")}</th>
                    <th className="p-3 font-semibold text-right">{t("leaves.balances.columns.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nx-line">
                  {vm.isBalancesLoading ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-nx-ink-3">
                        {t("common.loading")}
                      </td>
                    </tr>
                  ) : vm.balances.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-nx-ink-3">
                        {t("leaves.balances.empty")}
                      </td>
                    </tr>
                  ) : (
                    vm.balances.map((item: LeaveBalance) => (
                      <tr key={item.id || item.staffMemberId} className="hover:bg-nx-raised/30 transition-colors">
                        <td className="p-3">
                          <div className="font-medium text-nx-ink">{item.staffFullName}</div>
                          <div className="font-mono text-[11px] text-primary">{item.employeeCode}</div>
                        </td>
                        <td className="p-3 text-nx-ink-2">{item.departmentName || "—"}</td>
                        <td className="p-3 text-center font-mono font-medium text-nx-ink">{item.entitledDays}</td>
                        <td className="p-3 text-center font-mono text-nx-ink-2">{item.openingBalanceDays}</td>
                        <td className="p-3 text-center font-mono text-nx-ink-2">{item.carriedOverDays}</td>
                        <td className="p-3 text-center font-mono text-nx-ink-2">
                          {item.adjustedDays !== 0 ? (
                            <span className={item.adjustedDays > 0 ? "text-success" : "text-destructive"}>
                              {item.adjustedDays > 0 ? `+${item.adjustedDays}` : item.adjustedDays}
                            </span>
                          ) : (
                            "0"
                          )}
                        </td>
                        <td className="p-3 text-center font-mono text-destructive">{item.usedDays}</td>
                        <td className="p-3 text-center font-mono font-bold text-primary text-sm">
                          {item.remainingDays}
                        </td>
                        <td className="p-3">
                          {item.requiresReview ? (
                            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                              {t("leaves.balances.status.requiresReview")}
                            </Badge>
                          ) : (
                            <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
                              {t("leaves.balances.status.standard")}
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 text-right">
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
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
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
                <SelectValue placeholder={t("leaves.actions.allLeaveTypes", "All Leave Types")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="__all__">{t("leaves.actions.allLeaveTypes", "All Leave Types")}</SelectItem>
                {vm.leaveTypes.map((lt: LeaveType) => (
                  <SelectItem key={lt.id} value={lt.id}>
                    {lt.nameEn} ({lt.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card className="border-nx-line bg-nx-surface p-0 overflow-hidden shadow-none">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                    <th className="p-3 font-semibold">{t("leaves.requests.columns.employee")}</th>
                    <th className="p-3 font-semibold">{t("leaves.requests.columns.leaveType")}</th>
                    <th className="p-3 font-semibold">{t("leaves.requests.columns.dates")}</th>
                    <th className="p-3 font-semibold text-center">{t("leaves.requests.columns.duration")}</th>
                    <th className="p-3 font-semibold">{t("leaves.requests.columns.status")}</th>
                    <th className="p-3 font-semibold">{t("leaves.requests.columns.reason")}</th>
                    <th className="p-3 font-semibold text-right">{t("leaves.requests.columns.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-nx-line">
                  {vm.isRequestsLoading ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-nx-ink-3">
                        {t("common.loading")}
                      </td>
                    </tr>
                  ) : vm.requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-nx-ink-3">
                        {t("leaves.requests.empty")}
                      </td>
                    </tr>
                  ) : (
                    vm.requests.map((item: LeaveRequest) => (
                      <tr key={item.id} className="hover:bg-nx-raised/30 transition-colors">
                        <td className="p-3">
                          <div className="font-medium text-nx-ink">{item.staffFullName}</div>
                          <div className="font-mono text-[11px] text-primary">{item.employeeCode}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-nx-ink">{item.leaveTypeNameEn}</div>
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
                        </td>
                        <td className="p-3 text-nx-ink-2 font-mono">
                          {item.startDate} → {item.endDate}
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-sm text-nx-ink">
                          {item.totalDays} {t("leaves.common.days")}
                        </td>
                        <td className="p-3">
                          {item.status === "Pending" && (
                            <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                              {t("leaves.requests.status.pending")}
                            </Badge>
                          )}
                          {item.status === "Approved" && (
                            <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
                              {t("leaves.requests.status.approved")}
                            </Badge>
                          )}
                          {item.status === "Rejected" && (
                            <Badge className="border-destructive/20 bg-destructive/10 text-destructive text-[10px]">
                              {t("leaves.requests.status.rejected")}
                            </Badge>
                          )}
                          {item.status === "Cancelled" && (
                            <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                              {t("leaves.requests.status.cancelled")}
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 text-nx-ink-2 max-w-xs">
                          <p className="truncate text-xs">{item.reason}</p>
                          {item.decisionReason && (
                            <p className="text-[10px] text-nx-ink-3 italic mt-0.5">
                              Decision: {item.decisionReason}
                            </p>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.canApprove && (
                              <Button
                                size="sm"
                                onClick={() => vm.openDecisionModal(item, "approve")}
                                className="h-7 text-[11px] bg-primary text-nx-on-fill font-semibold hover:bg-primary/90 px-2.5"
                              >
                                {t("leaves.actions.approve")}
                              </Button>
                            )}
                            {item.canReject && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => vm.openDecisionModal(item, "reject")}
                                className="h-7 text-[11px] border-destructive/30 text-destructive hover:bg-destructive/10 px-2"
                              >
                                {t("leaves.actions.reject")}
                              </Button>
                            )}
                            {item.canCancel && (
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
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── TAB 3: Leave Types ─────────────────────────────────────── */}
      {vm.activeTab === "types" && (
        <Card className="border-nx-line bg-nx-surface p-0 overflow-hidden shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                  <th className="p-3 font-semibold">{t("leaves.types.columns.code")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.name")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.category")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.charging")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.limits")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.paid")}</th>
                  <th className="p-3 font-semibold">{t("leaves.types.columns.status")}</th>
                  <th className="p-3 font-semibold text-right">{t("leaves.types.columns.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.isLeaveTypesLoading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-nx-ink-3">
                      {t("common.loading")}
                    </td>
                  </tr>
                ) : vm.leaveTypes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-nx-ink-3">
                      {t("leaves.types.empty")}
                    </td>
                  </tr>
                ) : (
                  vm.leaveTypes.map((item: LeaveType) => (
                    <tr key={item.id} className="hover:bg-nx-raised/30 transition-colors">
                      <td className="p-3 font-mono font-bold text-primary">{item.code}</td>
                      <td className="p-3">
                        <div className="font-medium text-nx-ink">{item.nameEn}</div>
                        <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
                      </td>
                      <td className="p-3">
                        <Badge className="border-nx-line bg-nx-raised text-[10px] text-nx-ink">
                          {item.category}
                        </Badge>
                      </td>
                      <td className="p-3">
                        {item.deductsFromAnnualBalance ? (
                          <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px]">
                            {t("leaves.types.charging.deductsAnnual")}
                          </Badge>
                        ) : (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                            {t("leaves.types.charging.separate")}
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-nx-ink-2">
                        {item.maxDaysPerYear > 0 ? `${item.maxDaysPerYear}d/yr` : "∞"} |{" "}
                        {item.maxConsecutiveDays > 0 ? `max ${item.maxConsecutiveDays}d` : "∞"}
                      </td>
                      <td className="p-3">
                        {item.isPaid ? (
                          <span className="text-success font-medium">Paid</span>
                        ) : (
                          <span className="text-nx-ink-3 font-medium">Unpaid</span>
                        )}
                      </td>
                      <td className="p-3">
                        {item.isActive ? (
                          <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
                            Active
                          </Badge>
                        ) : (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                            Inactive
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            vm.setEditingLeaveType(item);
                            vm.setLeaveTypeModalOpen(true);
                          }}
                          className="h-7 text-[11px] border-nx-line text-nx-ink hover:bg-nx-raised px-2"
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── TAB 4: Public Holidays ─────────────────────────────────── */}
      {vm.activeTab === "holidays" && (
        <Card className="border-nx-line bg-nx-surface p-0 overflow-hidden shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                  <th className="p-3 font-semibold">{t("leaves.holidays.columns.date")}</th>
                  <th className="p-3 font-semibold">{t("leaves.holidays.columns.name")}</th>
                  <th className="p-3 font-semibold">{t("leaves.holidays.columns.scope")}</th>
                  <th className="p-3 font-semibold">{t("leaves.holidays.columns.status")}</th>
                  <th className="p-3 font-semibold text-right">{t("leaves.holidays.columns.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-nx-line">
                {vm.isHolidaysLoading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-nx-ink-3">
                      {t("common.loading")}
                    </td>
                  </tr>
                ) : vm.holidays.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-nx-ink-3">
                      {t("leaves.holidays.empty")}
                    </td>
                  </tr>
                ) : (
                  vm.holidays.map((item: PublicHoliday) => (
                    <tr key={item.id} className="hover:bg-nx-raised/30 transition-colors">
                      <td className="p-3 font-mono font-medium text-nx-ink">{item.date}</td>
                      <td className="p-3">
                        <div className="font-medium text-nx-ink">{item.nameEn}</div>
                        <div className="text-[11px] text-nx-ink-3">{item.nameAr}</div>
                      </td>
                      <td className="p-3 text-nx-ink-2">
                        {item.branchId ? `Branch: ${item.branchId}` : t("leaves.holidays.allBranches")}
                      </td>
                      <td className="p-3">
                        {item.isActive ? (
                          <Badge className="border-success/20 bg-success/10 text-success text-[10px]">
                            Observed
                          </Badge>
                        ) : (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px]">
                            Optional
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-right">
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
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => vm.deleteHoliday(item.id)}
                            className="h-7 text-[11px] border-destructive/20 text-destructive hover:bg-destructive/10 px-2"
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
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

            {vm.isLoadingUpcomingLeaves ? (
              <p className="p-4 text-center text-xs text-nx-ink-3 animate-pulse">{t("common.loading")}</p>
            ) : vm.upcomingLeaves.length === 0 ? (
              <p className="p-4 text-center text-xs text-nx-ink-3">{t("leaves.reports.noUpcoming")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                      <th className="p-2.5 font-semibold">{t("leaves.requests.columns.employee")}</th>
                      <th className="p-2.5 font-semibold">{t("leaves.requests.columns.type")}</th>
                      <th className="p-2.5 font-semibold">{t("leaves.requests.columns.startDate")}</th>
                      <th className="p-2.5 font-semibold">{t("leaves.requests.columns.endDate")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.requests.columns.days")}</th>
                      <th className="p-2.5 font-semibold">{t("leaves.requests.columns.reason")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nx-line">
                    {vm.upcomingLeaves.map((l) => (
                      <tr key={l.leaveRequestId} className="hover:bg-nx-raised/30 transition-colors">
                        <td className="p-2.5">
                          <span className="font-semibold text-nx-ink">{l.fullName}</span>
                          <span className="block font-mono text-[10px] text-nx-ink-3">[{l.employeeCode}]</span>
                        </td>
                        <td className="p-2.5 text-nx-ink">{l.leaveTypeNameEn}</td>
                        <td className="p-2.5 font-mono text-nx-ink-2">{l.startDate}</td>
                        <td className="p-2.5 font-mono text-nx-ink-2">{l.endDate}</td>
                        <td className="p-2.5 font-mono font-bold text-center text-nx-ink">{l.totalDays}</td>
                        <td className="p-2.5 text-nx-ink-3 truncate max-w-xs">{l.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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

            {vm.summaryReport?.items && vm.summaryReport.items.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-nx-line bg-nx-raised/50 text-nx-ink-3">
                      <th className="p-2.5 font-semibold">{t("leaves.balances.columns.employee")}</th>
                      <th className="p-2.5 font-semibold">{t("leaves.balances.columns.department")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.balances.columns.entitled")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.balances.columns.carriedOver")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.balances.columns.used")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.balances.columns.remaining")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.reports.metrics.utilization")}</th>
                      <th className="p-2.5 font-semibold text-center">{t("leaves.reports.status")}</th>
                      <th className="p-2.5 font-semibold text-right">{t("common.actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nx-line">
                    {vm.summaryReport.items.map((item) => (
                      <tr key={item.staffMemberId} className="hover:bg-nx-raised/30 transition-colors">
                        <td className="p-2.5">
                          <span className="font-semibold text-nx-ink">{item.fullName}</span>
                          <span className="block font-mono text-[10px] text-nx-ink-3">[{item.employeeCode}]</span>
                        </td>
                        <td className="p-2.5 text-nx-ink-3">{item.departmentName || "—"}</td>
                        <td className="p-2.5 font-mono text-center text-nx-ink">{item.entitledDays}</td>
                        <td className="p-2.5 font-mono text-center text-nx-ink-2">{item.carriedOverDays}</td>
                        <td className="p-2.5 font-mono text-center text-warning font-semibold">{item.usedDays}</td>
                        <td className="p-2.5 font-mono text-center font-bold text-success">{item.remainingDays}</td>
                        <td className="p-2.5 font-mono text-center text-nx-ink">
                          <span className="rounded bg-nx-raised px-1.5 py-0.5 text-[10px]">
                            {item.utilizationRate}%
                          </span>
                        </td>
                        <td className="p-2.5 text-center">
                          {item.requiresReview ? (
                            <Badge className="border-warning/20 bg-warning/10 text-[10px] text-warning">
                              {t("leaves.reports.flagReview")}
                            </Badge>
                          ) : (
                            <Badge className="border-success/20 bg-success/10 text-[10px] text-success">
                              {t("leaves.reports.flagOk")}
                            </Badge>
                          )}
                        </td>
                        <td className="p-2.5 text-right">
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
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-4 text-center text-xs text-nx-ink-3">{t("leaves.balances.noBalances")}</p>
            )}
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
