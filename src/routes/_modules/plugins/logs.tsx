import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PluginExecutionLogsView } from "@modules/plugins/installed/src/presentation/views/PluginExecutionLogsView";

export const Route = createFileRoute("/_modules/plugins/logs")({
  component: PluginsLogsPage,
  head: () =>
    routeHead({
      title: "Execution Logs | Plugins",
      description: "Browse execution logs across all installed plugins",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginsLogsPage() {
  return (
    <ModuleErrorBoundary moduleName="plugins.executionLogsTitle">
      <PluginExecutionLogsView />
    </ModuleErrorBoundary>
  );
}
