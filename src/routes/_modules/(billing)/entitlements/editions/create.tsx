import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionWizardView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/editions/create")({
  component: CreateEditionPage,
  head: () =>
    routeHead({
      title: "Create Edition",
      description:
        "Create a new subscription edition with billing cycles, pricing, and feature configuration",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CreateEditionPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.create">
      <EditionWizardView />
    </ModuleErrorBoundary>
  );
}
