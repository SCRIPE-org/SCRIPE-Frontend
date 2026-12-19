import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FacilityListView } from "@modules/venue/facility/src/presentation/views/FacilityListView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/facilities")({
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
