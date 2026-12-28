import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { IdentityProviderDetailView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute(
  "/_modules/(administration)/settings/identity-providers/create",
)({
  component: IdentityProviderCreatePage,
  head: () =>
    routeHead({
      title: "Create Identity Provider",
      description: "Configure a new external identity provider for SSO",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function IdentityProviderCreatePage() {
  return (
    <ModuleErrorBoundary moduleName="identityProviders.createTitle">
      <IdentityProviderDetailView />
    </ModuleErrorBoundary>
  );
}
