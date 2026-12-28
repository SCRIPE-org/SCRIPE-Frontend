import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { FeaturesView } from "@modules/entitlements/features";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/features")({
  component: FeaturesPage,
  head: () =>
    routeHead({
      title: "Features",
      description: "Manage the feature catalog for edition-based feature gating",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FeaturesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.features.title">
      <FeaturesView />
    </ModuleErrorBoundary>
  );
}
