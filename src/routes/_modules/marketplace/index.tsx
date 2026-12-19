import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { AppListingsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/")({
  component: MarketplacePage,
  head: () =>
    routeHead({
      title: "App Listings | Marketplace",
      description:
        "Browse and manage all marketplace app listings — publish, feature, and set pricing.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplacePage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.title">
      <AppListingsView />
    </ModuleErrorBoundary>
  );
}
