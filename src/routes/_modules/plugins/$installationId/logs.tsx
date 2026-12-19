import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/(workspace-plugins)/plugins/[installationId]/error";
import NotFound from "@/app/(modules)/not-found";
import { PluginLogsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/plugins/$installationId/logs")({
  component: PluginLogsPage,
  head: () =>
    routeHead({
      title: "Plugin Execution Logs",
      description: "View execution logs for an installed plugin",
    }),
  pendingComponent: Loading,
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
