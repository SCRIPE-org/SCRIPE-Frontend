import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPricingOverviewView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/(catalog-pricing)/catalog-pricing/")({
  component: CatalogPricingOverviewPage,
  head: () =>
    routeHead({
      title: "Catalog & Pricing | SCRIPE",
      description:
        "Standalone catalog offerings, branch-scoped pricing, and server-authoritative quotes.",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CatalogPricingOverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.overview.title">
      <CatalogPricingOverviewView />
    </ModuleErrorBoundary>
  );
}
