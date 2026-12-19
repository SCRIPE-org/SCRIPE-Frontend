import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { IdentityProviderDetailView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/identity-providers/create")({
  component: IdentityProviderCreatePage,
  head: () =>
    routeHead({
      title: "Create Identity Provider",
      description: "Configure a new external identity provider for SSO",
    }),
  pendingComponent: Loading,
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
