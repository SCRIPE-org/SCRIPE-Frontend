import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionDetailView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/$id/")({
  component: EditionDetailPage,
  head: () =>
    routeHead({
      title: "Edition Features",
      description: "Manage features and limits for this subscription edition",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditionDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.manageFeatures">
      <EditionDetailView editionId={id} />
    </ModuleErrorBoundary>
  );
}
