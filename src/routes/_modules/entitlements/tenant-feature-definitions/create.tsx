import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { FeatureDefinitionFormView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-feature-definitions/create")({
  component: CreateFeatureDefinitionPage,
  head: () =>
    routeHead({
      title: "Create Feature Definition",
      description: "Create a new feature definition for use in tenant edition plans",
    }),
  pendingComponent: Loading,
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
