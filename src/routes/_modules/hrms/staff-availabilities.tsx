import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * StaffAvailability Page
 *
 * Server component that imports and renders the StaffAvailability list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffAvailabilityListView } from "@modules/hrms/staff-availability/src/presentation/views/StaffAvailabilityListView";

export const Route = createFileRoute("/_modules/hrms/staff-availabilities")({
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
