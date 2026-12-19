import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * StaffAssignment Page
 *
 * Server component that imports and renders the StaffAssignment list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffAssignmentListView } from "@modules/hrms/staff-assignment/src/presentation/views/StaffAssignmentListView";

export const Route = createFileRoute("/_modules/hrms/staff-assignments")({
  component: StaffAssignmentsPage,
  head: () =>
    routeHead({
      title: "Staff Assignments",
      description: "Manage Staff Assignments",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function StaffAssignmentsPage() {
  return (
    <ModuleErrorBoundary moduleName="staffAssignment.title">
      <StaffAssignmentListView />
    </ModuleErrorBoundary>
  );
}
