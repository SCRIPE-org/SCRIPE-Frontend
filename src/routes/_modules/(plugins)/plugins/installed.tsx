import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-plugins/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { InstalledPluginsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(plugins)/plugins/installed")({
  component: InstalledPluginsPage,
  head: () =>
    routeHead({
      title: "Installed Plugins",
      description: "Manage your installed plugins",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function InstalledPluginsPage() {
  return (
    <ModuleErrorBoundary moduleName="plugins.installed">
      <InstalledPluginsView />
    </ModuleErrorBoundary>
  );
}
