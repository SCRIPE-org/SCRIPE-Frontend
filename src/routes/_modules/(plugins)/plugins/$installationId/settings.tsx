import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/workspace-plugins/plugins/detail-installationId/Error";
import NotFound from "@/shell/modules/NotFound";
import { PluginSettingsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(plugins)/plugins/$installationId/settings")({
  component: PluginSettingsPage,
  head: () =>
    routeHead({
      title: "Plugin Settings",
      description: "Configure settings for an installed plugin",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PluginSettingsPage() {
  const { installationId } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="plugins.settings">
      <PluginSettingsView installationId={installationId} />
    </ModuleErrorBoundary>
  );
}
