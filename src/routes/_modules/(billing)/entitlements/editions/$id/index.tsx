import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionDetailView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/editions/$id/")({
  component: EditionDetailPage,
  head: () =>
    routeHead({
      title: "Edition Features",
      description: "Manage features and limits for this subscription edition",
    }),
  pendingComponent: DetailRecordPending,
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
