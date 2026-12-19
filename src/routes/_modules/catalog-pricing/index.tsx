import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-catalog-pricing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogPricingOverviewView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/catalog-pricing/")({
  component: CatalogPricingOverviewPage,
  head: () =>
    routeHead({
      title: "Catalog & Pricing | SCRIPE",
      description:
        "Standalone catalog offerings, branch-scoped pricing, and server-authoritative quotes.",
    }),
  pendingComponent: Loading,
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
