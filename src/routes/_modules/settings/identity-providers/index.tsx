import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { IdentityProvidersView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/identity-providers/")({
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
