import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EditionCategoriesView } from "@modules/entitlements/edition-categories";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/edition-categories")({
  component: EditionCategoriesPage,
  head: () =>
    routeHead({
      title: "Edition Categories",
      description: "Manage edition categories for plan grouping on pricing pages",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditionCategoriesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.categories.title">
      <EditionCategoriesView />
    </ModuleErrorBoundary>
  );
}
