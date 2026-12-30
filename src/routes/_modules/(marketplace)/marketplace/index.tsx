import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { AppListingsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/")({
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
