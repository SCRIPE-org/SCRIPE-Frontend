import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionWizardView } from "@modules/entitlements/editions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/editions/create")({
  component: CreateEditionPage,
  head: () =>
    routeHead({
      title: "Create Edition",
      description:
        "Create a new subscription edition with billing cycles, pricing, and feature configuration",
    }),
  pendingComponent: Loading,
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
