import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourcesWorkspaceView } from "@modules/venue/resources/src/presentation/views/ResourcesWorkspaceView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/resources/")({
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
