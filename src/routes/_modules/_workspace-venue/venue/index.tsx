import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { VenueOverviewView } from "@modules/venue/venue-overview/src/presentation/views/VenueOverviewView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/")({
  component: VenuePage,
  head: () =>
    routeHead({
      title: "Venue Command Center",
      description:
        "Operational overview, KPI health metrics, and fast navigation for venue management.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenuePage() {
  return (
    <ModuleErrorBoundary moduleName="venue.title">
      <VenueOverviewView />
    </ModuleErrorBoundary>
  );
}
