import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { OAuthAppDetailView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/oauth-apps/create")({
  component: OAuthAppCreatePage,
  head: () =>
    routeHead({
      title: "Create OAuth Application",
      description: "Register a new third-party OAuth application",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OAuthAppCreatePage() {
  return (
    <ModuleErrorBoundary moduleName="oauthApps.createTitle">
      <OAuthAppDetailView />
    </ModuleErrorBoundary>
  );
}
