import { useI18n } from "@core/providers/i18n-provider";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
import type { LeaveType } from "../../domain/entities/LeaveType";
import type { LeaveRequest } from "../../domain/entities/LeaveRequest";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveRequests({ vm }: LeavePanelProps) {
  const { t, language } = useI18n();
  const { canApproveRequest, canRejectRequest, canCancelRequest } = vm.permissions;
  return (
    <div className="space-y-4">
      {/* Requests Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={vm.requestStatusFilter || "__all__"}
          onValueChange={(val) => vm.setRequestStatusFilter(val === "__all__" ? "" : val)}
        >
          <SelectTrigger
            aria-label={t("leaves.actions.allStatuses")}
            className="h-8 w-44 border-nx-line bg-nx-surface text-xs text-nx-ink"
          >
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
          <SelectTrigger
            aria-label={t("leaves.actions.allLeaveTypes")}
            className="h-8 w-52 border-nx-line bg-nx-surface text-xs text-nx-ink"
          >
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
                <span className="text-nx-ink-2 font-mono tabular-nums" dir="ltr">
                  {formatHrmsDate(item.startDate, language)} →{" "}
                  {formatHrmsDate(item.endDate, language)}
                </span>
              ),
            },
            {
              key: "totalDays",
              label: t("leaves.requests.columns.duration"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono font-bold text-sm text-nx-ink">
                  {t("leaves.common.dayCount", { count: item.totalDays })}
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
                    <p className="text-[10px] text-nx-ink-3 italic mt-0.5">{item.decisionReason}</p>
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
                      className="h-7 text-[11px] font-semibold px-2.5"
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
  );
}
