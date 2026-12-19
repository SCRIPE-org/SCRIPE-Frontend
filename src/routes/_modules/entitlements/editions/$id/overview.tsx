import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionOverviewView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/$id/overview")({
  component: EditionOverviewPage,
  head: () =>
    routeHead({
      title: "Edition Overview",
      description: "View the complete configuration of this subscription edition",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditionOverviewPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.wizard.overview">
      <EditionOverviewView editionId={id} />
    </ModuleErrorBoundary>
  );
}
