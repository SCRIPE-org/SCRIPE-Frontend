import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionEditWizardView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/$id/edit")({
  component: EditEditionPage,
  head: () =>
    routeHead({
      title: "Edit Edition",
      description:
        "Edit subscription edition settings — billing cycles, trial configuration, and core metadata",
    }),
  pendingComponent: Loading,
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
