import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-plugins)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { InstalledPluginsView } from "@modules/plugins";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/plugins/installed")({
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
