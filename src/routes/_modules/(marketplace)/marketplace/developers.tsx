import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { DevelopersView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/developers")({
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
