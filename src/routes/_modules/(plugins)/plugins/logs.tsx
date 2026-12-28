import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-plugins/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PluginExecutionLogsView } from "@modules/plugins/installed/src/presentation/views/PluginExecutionLogsView";

export const Route = createFileRoute("/_modules/(plugins)/plugins/logs")({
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
