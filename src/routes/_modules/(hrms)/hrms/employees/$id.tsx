import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeProfileView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeProfileView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/employees/$id")({
  component: EmployeeProfilePage,
  head: () =>
    routeHead({
      title: "Employee Profile | SCRIPE HRMS",
      description: "View and edit employee profile, organization placement, and reporting line",
    }),
  pendingComponent: DetailRecordPending,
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
