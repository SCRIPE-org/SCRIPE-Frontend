import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { DailyWagesView } from "@modules/hrms/daily-wages";

export const Route = createFileRoute("/_modules/(hrms)/hrms/daily-wages")({
  component: DailyWagesPage,
  head: () =>
    routeHead({
      title: "Daily-Wage Labour | SCRIPE HRMS",
      description: "Manage daily-wage payable units, approvals, and payroll integration",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DailyWagesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.dailyWages">
      <DailyWagesView />
    </ModuleErrorBoundary>
  );
}
