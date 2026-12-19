import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeProfileView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeProfileView";

export const Route = createFileRoute("/_modules/hrms/employees/$id")({
  component: EmployeeProfilePage,
  head: () =>
    routeHead({
      title: "Employee Profile | SCRIPE HRMS",
      description: "View and edit employee profile, organization placement, and reporting line",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EmployeeProfilePage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="hrms.employeeProfile">
      <EmployeeProfileView id={id} />
    </ModuleErrorBoundary>
  );
}
