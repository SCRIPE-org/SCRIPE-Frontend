import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-plugins/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { DefinitionsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(plugins)/plugins/definitions")({
  component: PluginDefinitionsPage,
  head: () =>
    routeHead({
      title: "Plugin Definitions | Plugins",
      description:
        "Register and manage plugin definitions — the platform-level registry of all available plugins.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginDefinitionsPage() {
  return (
    <ModuleErrorBoundary moduleName="plugins.definitions">
      <DefinitionsView />
    </ModuleErrorBoundary>
  );
}
