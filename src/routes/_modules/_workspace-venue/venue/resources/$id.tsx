import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
