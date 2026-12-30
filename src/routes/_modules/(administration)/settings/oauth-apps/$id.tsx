import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { OAuthAppDetailView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/oauth-apps/$id")({
  component: OAuthAppDetailPage,
  head: () =>
    routeHead({
      title: "OAuth Application Details",
      description: "View and configure OAuth application settings",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OAuthAppDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="oauthApps.detailTitle">
      <OAuthAppDetailView appId={id} />
    </ModuleErrorBoundary>
  );
}
