import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
