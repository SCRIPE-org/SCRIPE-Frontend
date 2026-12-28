import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-plugins/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PluginCatalogView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(plugins)/plugins/catalog")({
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
