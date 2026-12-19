import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-catalog-pricing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPriceQuotesView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/catalog-pricing/quotes")({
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
