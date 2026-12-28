import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * StaffAssignment Page
 *
 * TanStack route that imports and renders the StaffAssignment list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffAssignmentListView } from "@modules/hrms/staff-assignment/src/presentation/views/StaffAssignmentListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/staff-assignments")({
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
