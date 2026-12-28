import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EntitiesCatalogView } from "@modules/data-transfer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route handler for /data-exchange rendering the Entities Catalog View.
 */

export const Route = createFileRoute("/_modules/(administration)/data-exchange/")({
  component: DataExchangeEntitiesPage,
  head: () =>
    routeHead({
      title: "SCRIPE Data Exchange Entities Catalog",
      description:
        "Enterprise data exchange entity catalog, template generation, and quota management",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DataExchangeEntitiesPage() {
  return (
    <ModuleErrorBoundary moduleName="dataTransferEntities.title">
      <EntitiesCatalogView />
    </ModuleErrorBoundary>
  );
}
