import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourceDetailView } from "@modules/venue/resources/src/presentation/views/ResourceDetailView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/resources/$id")({
  component: ResourceDetailPage,
  head: () =>
    routeHead({
      title: "Court Details | SCRIPE Venue",
      description: "Operational space detail, working hours, booking slot, and pricing.",
    }),
  pendingComponent: DetailRecordPending,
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
