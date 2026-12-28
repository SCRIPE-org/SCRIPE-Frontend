import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { IdentityProvidersView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/identity-providers/")({
  component: IdentityProvidersPage,
  head: () =>
    routeHead({
      title: "Identity Providers",
      description: "Configure external SSO identity providers (OIDC, OAuth2, SAML)",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function IdentityProvidersPage() {
  return (
    <ModuleErrorBoundary moduleName="identityProviders.title">
      <IdentityProvidersView />
    </ModuleErrorBoundary>
  );
}
