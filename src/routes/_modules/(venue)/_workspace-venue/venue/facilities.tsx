import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FacilityListView } from "@modules/venue/facility/src/presentation/views/FacilityListView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/facilities")({
  component: FacilitiesPage,
  head: () =>
    routeHead({
      title: "Facility Registry",
      description: "Register and manage the physical facilities inside your venues.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FacilitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="facility.title">
      <FacilityListView />
    </ModuleErrorBoundary>
  );
}
