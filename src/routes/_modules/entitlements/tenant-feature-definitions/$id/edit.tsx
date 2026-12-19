import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { FeatureDefinitionFormView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-feature-definitions/$id/edit")({
  component: EditFeatureDefinitionPage,
  head: () =>
    routeHead({
      title: "Edit Feature Definition",
      description: "Edit feature definition configuration, value types, and limits",
    }),
  pendingComponent: Loading,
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
