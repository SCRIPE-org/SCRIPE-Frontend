import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PayrollManagementView } from "@modules/hrms/payroll";

export const Route = createFileRoute("/_modules/hrms/payroll")({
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
