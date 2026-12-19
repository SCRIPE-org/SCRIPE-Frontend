import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { DefinitionsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/plugins/definitions")({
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
