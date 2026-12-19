import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { PluginCatalogView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/plugins/catalog")({
  component: PluginCatalogPage,
  head: () =>
    routeHead({
      title: "Plugin Catalog",
      description: "Browse and install plugins from the SCRIPE marketplace",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginCatalogPage() {
  return (
    <ModuleErrorBoundary moduleName="plugins.catalog">
      <PluginCatalogView />
    </ModuleErrorBoundary>
  );
}
