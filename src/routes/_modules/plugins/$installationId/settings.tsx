import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/(workspace-plugins)/plugins/[installationId]/error";
import NotFound from "@/app/(modules)/not-found";
import { PluginSettingsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/plugins/$installationId/settings")({
  component: PluginSettingsPage,
  head: () =>
    routeHead({
      title: "Plugin Settings",
      description: "Configure settings for an installed plugin",
    }),
  pendingComponent: Loading,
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
