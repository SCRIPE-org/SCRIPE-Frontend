import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-catalog-pricing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogOfferingsView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/(catalog-pricing)/catalog-pricing/offerings")({
  component: CatalogOfferingsPage,
  head: () =>
    routeHead({
      title: "Catalog Offerings | SCRIPE",
      description: "Create and publish tenant or operationally scoped commercial offerings.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CatalogOfferingsPage() {
  return (
    <ModuleErrorBoundary moduleName="catalogPricing.offerings.title">
      <CatalogOfferingsView />
    </ModuleErrorBoundary>
  );
}
