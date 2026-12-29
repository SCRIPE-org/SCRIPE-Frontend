import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Card } from "@core/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import type { UpcomingApprovedLeaveItem } from "../../domain/entities/LeaveReports";
import type { LeavePanelProps } from "./LeavePanelProps";
import { formatHrmsDate } from "../../../../shared/utils/hrmsDateFormat";
export function UpcomingLeaves({ vm }: LeavePanelProps) {
  const { t, language } = useI18n();
  type UpcomingRow = UpcomingApprovedLeaveItem & { id: string };
  const { upcomingLeaves } = vm;
  const upcomingRows = useMemo<UpcomingRow[]>(
    () => upcomingLeaves.map((item) => ({ ...item, id: item.leaveRequestId })),
    [upcomingLeaves],
  );
  return (
    <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink space-y-3 shadow-none">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-nx-line pb-3">
        <div>
          <h3 className="text-sm font-bold text-nx-ink">{t("leaves.reports.upcomingTitle")}</h3>
          <p className="text-xs text-nx-ink-3">{t("leaves.reports.upcomingSubtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-nx-ink-3">{t("leaves.reports.daysAhead")}:</span>
          <Select
            value={vm.upcomingDaysFilter.toString()}
            onValueChange={(val) => vm.setUpcomingDaysFilter(parseInt(val, 10))}
          >
            <SelectTrigger
              aria-label={t("leaves.reports.daysAhead")}
              className="h-7 w-28 border-nx-line bg-nx-surface text-xs font-mono font-bold text-nx-ink"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
              {[7, 14, 30, 60, 90].map((d) => (
                <SelectItem key={d} value={d.toString()}>
                  {t("leaves.common.dayCount", { count: d })}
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
                  {language === "ar" ? l.leaveTypeNameAr || l.leaveTypeNameEn : l.leaveTypeNameEn}
                </span>
              ),
            },
            {
              key: "startDate",
              label: t("leaves.requests.columns.startDate"),
              render: (_v, l) => (
                <span className="font-mono text-nx-ink-2" dir="ltr">
                  {formatHrmsDate(l.startDate, language)}
                </span>
              ),
            },
            {
              key: "endDate",
              label: t("leaves.requests.columns.endDate"),
              render: (_v, l) => (
                <span className="font-mono text-nx-ink-2" dir="ltr">
                  {formatHrmsDate(l.endDate, language)}
                </span>
              ),
            },
            {
              key: "totalDays",
              label: t("leaves.requests.columns.days"),
              align: "center",
              render: (_v, l) => (
                <span className="font-mono font-bold text-nx-ink">{l.totalDays}</span>
              ),
            },
            {
              key: "reason",
              label: t("leaves.requests.columns.reason"),
              hideOnMobile: true,
              render: (_v, l) => (
                <span className="text-nx-ink-3 truncate max-w-xs block">{l.reason}</span>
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
  );
}
