import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { CellStatusDot, TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import type { LeaveBalanceSummaryItem } from "../../domain/entities/LeaveReports";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveAudit({ vm }: LeavePanelProps) {
  const { t } = useI18n();
  const { canAdjustBalance } = vm.permissions;
  type BalanceSummaryAuditRow = LeaveBalanceSummaryItem & { id: string };
  const items = vm.summaryReport?.items;
  const summaryAuditRows = useMemo<BalanceSummaryAuditRow[]>(
    () =>
      (items ?? []).map((item) => ({
        ...item,
        id: item.staffMemberId,
      })),
    [items],
  );
  return (
    <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink space-y-3 shadow-none">
      <div className="border-b border-nx-line pb-3">
        <h3 className="text-sm font-bold text-nx-ink">
          {t("leaves.reports.utilizationAuditTitle")}
        </h3>
        <p className="text-xs text-nx-ink-3">{t("leaves.reports.utilizationAuditSubtitle")}</p>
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
                <span className="font-mono text-nx-ink-2">{item.carriedOverDays}</span>
              ),
            },
            {
              key: "usedDays",
              label: t("leaves.balances.columns.used"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono text-warning font-semibold">{item.usedDays}</span>
              ),
            },
            {
              key: "remainingDays",
              label: t("leaves.balances.columns.remaining"),
              align: "center",
              render: (_v, item) => (
                <span className="font-mono font-bold text-success">{item.remainingDays}</span>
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
  );
}
