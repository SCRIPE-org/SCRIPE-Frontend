import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { OAuthAppsView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/oauth-apps/")({
  component: OAuthAppsPage,
  head: () =>
    routeHead({
      title: "OAuth Applications",
      description: "Manage third-party applications that authenticate via SCRIPE (OIDC Server)",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OAuthAppsPage() {
  return (
    <ModuleErrorBoundary moduleName="oauthApps.title">
      <OAuthAppsView />
    </ModuleErrorBoundary>
  );
}
