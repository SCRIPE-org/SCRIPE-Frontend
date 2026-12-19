import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { FeatureDefinitionFormView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-feature-definitions/$id/")({
  component: FeatureDefinitionViewPage,
  head: () =>
    routeHead({
      title: "Feature Definition Details",
      description: "View feature definition configuration, limits, and value types",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FeatureDefinitionViewPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.view">
      <FeatureDefinitionFormView featureId={id} isViewMode={true} />
    </ModuleErrorBoundary>
  );
}
