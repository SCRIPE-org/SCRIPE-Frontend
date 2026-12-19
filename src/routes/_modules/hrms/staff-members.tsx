import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * StaffMember Page (Backward Compatibility Route)
 *
 * Server component rendering the Employee Directory Workspace at the legacy /hrms/staff-members URL.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const Route = createFileRoute("/_modules/hrms/staff-members")({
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
