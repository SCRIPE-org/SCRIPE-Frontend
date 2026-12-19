import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { OAuthAppDetailView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/oauth-apps/$id")({
  component: OAuthAppDetailPage,
  head: () =>
    routeHead({
      title: "OAuth Application Details",
      description: "View and configure OAuth application settings",
    }),
  pendingComponent: Loading,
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
