import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { IdentityProviderDetailView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/identity-providers/$id")({
  component: IdentityProviderDetailPage,
  head: () =>
    routeHead({
      title: "Identity Provider Details",
      description: "View and configure identity provider settings",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function IdentityProviderDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="identityProviders.detailTitle">
      <IdentityProviderDetailView providerId={id} />
    </ModuleErrorBoundary>
  );
}
