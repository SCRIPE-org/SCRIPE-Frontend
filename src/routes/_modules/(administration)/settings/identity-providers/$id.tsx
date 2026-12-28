import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { IdentityProviderDetailView } from "@modules/identity/identity-providers";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/identity-providers/$id")({
  component: IdentityProviderDetailPage,
  head: () =>
    routeHead({
      title: "Identity Provider Details",
      description: "View and configure identity provider settings",
    }),
  pendingComponent: DetailRecordPending,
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
