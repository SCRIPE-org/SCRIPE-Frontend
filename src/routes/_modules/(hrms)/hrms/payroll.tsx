import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PayrollManagementView } from "@modules/hrms/payroll";

export const Route = createFileRoute("/_modules/(hrms)/hrms/payroll")({
  component: PayrollPage,
  head: () =>
    routeHead({
      title: "Payroll Management | SCRIPE HRMS",
      description:
        "Payroll periods, draft calculation runs, and employee gross earnings breakdowns",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PayrollPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.payroll">
      <PayrollManagementView />
    </ModuleErrorBoundary>
  );
}
