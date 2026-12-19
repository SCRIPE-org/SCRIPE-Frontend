import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { DevelopersView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/developers")({
  component: MarketplaceDevelopersPage,
  head: () =>
    routeHead({
      title: "Developers | Marketplace",
      description: "Manage developer profiles and verify trusted publishers.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplaceDevelopersPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.developersTitle">
      <DevelopersView />
    </ModuleErrorBoundary>
  );
}
