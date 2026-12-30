import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { VenueOverviewView } from "@modules/venue/venue-overview/src/presentation/views/VenueOverviewView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/")({
  component: VenuePage,
  head: () =>
    routeHead({
      title: "Venue Command Center",
      description:
        "Operational overview, KPI health metrics, and fast navigation for venue management.",
    }),
  pendingComponent: DashboardOverviewPending,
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
