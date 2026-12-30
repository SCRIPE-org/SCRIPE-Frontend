import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourcesWorkspaceView } from "@modules/venue/resources/src/presentation/views/ResourcesWorkspaceView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/resources/")({
  component: VenueResourcesPage,
  head: () =>
    routeHead({
      title: "Courts & Spaces | SCRIPE Venue",
      description: "Manage venue courts, spaces, working hours, booking slots, and pricing.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenueResourcesPage() {
  return (
    <ModuleErrorBoundary moduleName="venue.resources.title">
      <ResourcesWorkspaceView />
    </ModuleErrorBoundary>
  );
}
