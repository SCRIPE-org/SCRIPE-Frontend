import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * StaffMember Page (Backward Compatibility Route)
 *
 * TanStack route rendering the Employee Directory Workspace at the legacy /hrms/staff-members URL.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/staff-members")({
  component: StaffMembersPage,
  head: () =>
    routeHead({
      title: "Staff Members | SCRIPE HRMS",
      description: "Manage Staff Members & Employees",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function StaffMembersPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.staffMember">
      <EmployeeDirectoryView />
    </ModuleErrorBoundary>
  );
}
