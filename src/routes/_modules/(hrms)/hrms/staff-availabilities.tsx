import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * StaffAvailability Page
 *
 * TanStack route that imports and renders the StaffAvailability list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffAvailabilityListView } from "@modules/hrms/staff-availability/src/presentation/views/StaffAvailabilityListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/staff-availabilities")({
  component: StaffAvailabilitiesPage,
  head: () =>
    routeHead({
      title: "Staff Availabilities",
      description: "Manage Staff Availabilities",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function StaffAvailabilitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="staffAvailability.title">
      <StaffAvailabilityListView />
    </ModuleErrorBoundary>
  );
}
