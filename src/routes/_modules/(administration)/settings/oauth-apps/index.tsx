import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { OAuthAppsView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/oauth-apps/")({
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
