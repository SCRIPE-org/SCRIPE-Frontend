import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantFeatureDefinitionsView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-feature-definitions/")({
  component: TenantFeatureDefinitionsPage,
  head: () =>
    routeHead({
      title: "Feature Definitions",
      description: "Manage the catalog of feature definitions available for tenant plans",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantFeatureDefinitionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.title">
      <TenantFeatureDefinitionsView />
    </ModuleErrorBoundary>
  );
}
