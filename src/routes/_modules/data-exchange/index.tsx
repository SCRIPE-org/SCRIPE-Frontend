import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EntitiesCatalogView } from "@modules/data-transfer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route handler for /data-exchange rendering the Entities Catalog View.
 */

export const Route = createFileRoute("/_modules/data-exchange/")({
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
