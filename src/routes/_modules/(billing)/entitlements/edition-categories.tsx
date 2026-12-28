import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EditionCategoriesView } from "@modules/entitlements/edition-categories";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/edition-categories")({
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
