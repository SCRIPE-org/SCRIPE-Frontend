import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { FeatureDefinitionFormView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute(
  "/_modules/(billing)/entitlements/tenant-feature-definitions/create",
)({
  component: CreateFeatureDefinitionPage,
  head: () =>
    routeHead({
      title: "Create Feature Definition",
      description: "Create a new feature definition for use in tenant edition plans",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CreateFeatureDefinitionPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.create">
      <FeatureDefinitionFormView />
    </ModuleErrorBoundary>
  );
}
