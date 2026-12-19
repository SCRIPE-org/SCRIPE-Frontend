import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-catalog-pricing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { CatalogOfferingsView } from "@modules/catalog-pricing";

export const Route = createFileRoute("/_modules/catalog-pricing/offerings")({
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
