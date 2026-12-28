import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/workspace-plugins/plugins/detail-installationId/Error";
import NotFound from "@/shell/modules/NotFound";
import { PluginLogsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(plugins)/plugins/$installationId/logs")({
  component: PluginLogsPage,
  head: () =>
    routeHead({
      title: "Plugin Execution Logs",
      description: "View execution logs for an installed plugin",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginLogsPage() {
  const { installationId } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="plugins.logs">
      <PluginLogsView installationId={installationId} />
    </ModuleErrorBoundary>
  );
}
