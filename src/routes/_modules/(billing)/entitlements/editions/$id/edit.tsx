import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionEditWizardView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/editions/$id/edit")({
  component: EditEditionPage,
  head: () =>
    routeHead({
      title: "Edit Edition",
      description:
        "Edit subscription edition settings — billing cycles, trial configuration, and core metadata",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditEditionPage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.edit">
      <EditionEditWizardView editionId={id} />
    </ModuleErrorBoundary>
  );
}
