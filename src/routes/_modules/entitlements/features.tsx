import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { FeaturesView } from "@modules/entitlements/features";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/features")({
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
