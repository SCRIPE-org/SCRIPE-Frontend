import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExternalLocationsView } from "@modules/academy/locations/src/presentation/views/ExternalLocationsView";

export const Route = createFileRoute("/_modules/(academy)/academy/locations")({
  component: LocationsPage,
  head: () =>
    routeHead({
      title: "External Locations",
      description: "Manage unmanaged external facilities and venues for training delivery.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function LocationsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.locations">
      <ExternalLocationsView />
    </ModuleErrorBoundary>
  );
}
