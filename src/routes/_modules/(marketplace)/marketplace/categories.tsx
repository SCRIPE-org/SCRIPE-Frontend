import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-marketplace/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CategoriesView } from "@modules/marketplace";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(marketplace)/marketplace/categories")({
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
