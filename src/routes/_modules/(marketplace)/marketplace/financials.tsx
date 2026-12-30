import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { FinancialsView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/financials")({
  component: MarketplaceFinancialsPage,
  head: () =>
    routeHead({
      title: "Financials | Marketplace",
      description: "Track app purchases and process developer payouts.",
    }),
  pendingComponent: DashboardOverviewPending,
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
