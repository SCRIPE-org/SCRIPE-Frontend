import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PermissionsView } from "@modules/identity/permissions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/permissions")({
  component: PermissionsPage,
  head: () =>
    routeHead({
      title: "Permissions",
      description: "View and manage system-wide permission definitions",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PermissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="permission.title">
      <PermissionsView />
    </ModuleErrorBoundary>
  );
}
