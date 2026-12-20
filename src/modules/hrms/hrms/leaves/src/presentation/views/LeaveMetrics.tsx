import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import type { LeavePanelProps } from "./LeavePanelProps";
export function LeaveMetrics({ vm }: LeavePanelProps) {
  const { t } = useI18n();
  return (
    <>
      {" "}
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
    </>
  );
}
