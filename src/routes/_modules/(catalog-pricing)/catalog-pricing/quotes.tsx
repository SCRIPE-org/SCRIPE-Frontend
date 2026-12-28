import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-catalog-pricing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPriceQuotesView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/(catalog-pricing)/catalog-pricing/quotes")({
  component: CatalogPriceQuotesPage,
  head: () =>
    routeHead({
      title: "Price Quotes | SCRIPE",
      description: "Calculate, inspect, and override server-authoritative commercial price quotes.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CatalogPriceQuotesPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.quotes.title">
      <CatalogPriceQuotesView />
    </ModuleErrorBoundary>
  );
}
