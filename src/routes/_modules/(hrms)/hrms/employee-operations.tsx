import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeOperationsView } from "@modules/hrms/employee-operations";

export const Route = createFileRoute("/_modules/(hrms)/hrms/employee-operations")({
  component: EmployeeOperationsPage,
  head: () =>
    routeHead({
      title: "Advances, Penalties & Custody | SCRIPE HRMS",
      description: "Manage employee advances, disciplinary penalties, and asset custody",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EmployeeOperationsPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.employeeOperations">
      <EmployeeOperationsView />
    </ModuleErrorBoundary>
  );
}
