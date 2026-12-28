import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { OAuthAppDetailView } from "@modules/identity/oauth-apps";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/oauth-apps/create")({
  component: OAuthAppCreatePage,
  head: () =>
    routeHead({
      title: "Create OAuth Application",
      description: "Register a new third-party OAuth application",
    }),
  pendingComponent: ComposerFormPending,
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
