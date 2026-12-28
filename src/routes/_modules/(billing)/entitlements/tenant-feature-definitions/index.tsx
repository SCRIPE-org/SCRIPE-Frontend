import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantFeatureDefinitionsView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute(
  "/_modules/(billing)/entitlements/tenant-feature-definitions/",
)({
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
