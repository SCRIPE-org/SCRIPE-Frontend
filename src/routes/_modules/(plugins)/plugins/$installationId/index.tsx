import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/workspace-plugins/plugins/detail-installationId/Error";
import NotFound from "@/shell/modules/NotFound";
import { InstalledPluginDetailView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

/**
 * Route: /plugins/[installationId]
 *
 * Plugin detail page — loads InstalledPluginDetailView which embeds
 * the plugin's own UI via the PluginFrame (postMessage SDK bridge).
 *
 * H-07: Wires PluginFrame SDK to the installed plugin detail page.
 */

export const Route = createFileRoute("/_modules/(plugins)/plugins/$installationId/")({
  component: PluginDetailPage,
  head: () =>
    routeHead({
      title: "Plugin Detail",
      description: "View details and embedded UI for an installed plugin",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginDetailPage() {
  const { installationId } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="plugins.pluginDetailTitle">
      <InstalledPluginDetailView installationId={installationId} />
    </ModuleErrorBoundary>
  );
}
