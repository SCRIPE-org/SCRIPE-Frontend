import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { FeatureDefinitionFormView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute(
  "/_modules/(billing)/entitlements/tenant-feature-definitions/$id/edit",
)({
  component: EditFeatureDefinitionPage,
  head: () =>
    routeHead({
      title: "Edit Feature Definition",
      description: "Edit feature definition configuration, value types, and limits",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditFeatureDefinitionPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.edit">
      <FeatureDefinitionFormView featureId={id} />
    </ModuleErrorBoundary>
  );
}
