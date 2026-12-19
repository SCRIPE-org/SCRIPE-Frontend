import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourceDetailView } from "@modules/venue/resources/src/presentation/views/ResourceDetailView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/resources/$id")({
  component: ResourceDetailPage,
  head: () =>
    routeHead({
      title: "Court Details | SCRIPE Venue",
      description: "Operational space detail, working hours, booking slot, and pricing.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ResourceDetailPage() {
  const params = Route.useParams();
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="resources.detail.title">
      <ResourceDetailView resourceId={id} />
    </ModuleErrorBoundary>
  );
}
