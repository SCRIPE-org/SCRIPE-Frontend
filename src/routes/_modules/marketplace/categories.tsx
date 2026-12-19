import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-marketplace)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CategoriesView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/marketplace/categories")({
  component: MarketplaceCategoriesPage,
  head: () =>
    routeHead({
      title: "Categories | Marketplace",
      description: "Manage app categories for the marketplace storefront.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MarketplaceCategoriesPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.categoriesTitle">
      <CategoriesView />
    </ModuleErrorBoundary>
  );
}
