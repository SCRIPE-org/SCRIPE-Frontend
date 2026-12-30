import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { useLeaveWorkspace } from "../viewmodels/useLeaveManagementViewModel";
import { LeaveToolbar } from "./LeaveToolbar";
import { LeaveBalances } from "./LeaveBalances";
import { LeaveRequests } from "./LeaveRequests";
import { LeaveTypes } from "./LeaveTypes";
import { LeaveHolidays } from "./LeaveHolidays";
import { LeaveMetrics } from "./LeaveMetrics";
import { UpcomingLeaves } from "./UpcomingLeaves";
import { LeaveAudit } from "./LeaveAudit";
import { LeaveDialogs } from "./LeaveDialogs";
import { leaveTabs, useLeaveAccess } from "../viewmodels/useLeaveAccess";
export function LeaveManagementView() {
  const access = useLeaveAccess();
  return <LeaveWorkspace key={access.key} access={access} />;
}
function LeaveWorkspace({ access }: { access: ReturnType<typeof useLeaveAccess> }) {
  const { t } = useI18n();
  const vm = useLeaveWorkspace(access);
  return (
    <div className="space-y-6 text-nx-ink">
      {!vm.activeTab ? (
        <Alert variant="destructive">
          <AlertDescription>{t("errors.auth.unauthorized")}</AlertDescription>
        </Alert>
      ) : (
        <>
          <LeaveToolbar vm={vm} />
          <div
            role="tablist"
            className="flex border-b border-nx-line gap-2 pb-px overflow-x-auto"
          >
            {leaveTabs
              .filter((tab) => vm.tabs[tab])
              .map((tab) => (
                <Button
                  key={tab}
                  role="tab"
                  aria-selected={vm.activeTab === tab}
                  variant={vm.activeTab === tab ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => vm.setActiveTab(tab)}
                  className={
                    vm.activeTab === tab
                      ? "border-nx-line-hi font-semibold text-xs text-nx-ink"
                      : "text-xs text-nx-ink-3 hover:text-nx-ink"
                  }
                >
                  {t(labels[tab])}
                </Button>
              ))}
          </div>
          {vm.activeTab === "balances" && <LeaveBalances vm={vm} />}
          {vm.activeTab === "requests" && <LeaveRequests vm={vm} />}
          {vm.activeTab === "types" && <LeaveTypes vm={vm} />}
          {vm.activeTab === "holidays" && <LeaveHolidays vm={vm} />}
          {vm.activeTab === "reports" && (
            <div className="space-y-6">
              <LeaveMetrics vm={vm} />
              <UpcomingLeaves vm={vm} />
              <LeaveAudit vm={vm} />
            </div>
          )}
          <LeaveDialogs vm={vm} />
        </>
      )}
    </div>
  );
}

const labels = {
  balances: "leaves.tabs.balances",
  requests: "leaves.tabs.requests",
  types: "leaves.tabs.types",
  holidays: "leaves.tabs.holidays",
  reports: "leaves.tabs.reports",
} as const;
