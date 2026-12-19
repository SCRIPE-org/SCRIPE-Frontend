import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { FinancialsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/financials")({
  component: MarketplaceFinancialsPage,
  head: () =>
    routeHead({
      title: "Financials | Marketplace",
      description: "Track app purchases and process developer payouts.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplaceFinancialsPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.financialsTitle">
      <FinancialsView />
    </ModuleErrorBoundary>
  );
}
