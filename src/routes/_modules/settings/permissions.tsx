import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { PermissionsView } from "@modules/identity/permissions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/permissions")({
  component: PermissionsPage,
  head: () =>
    routeHead({
      title: "Permissions",
      description: "View and manage system-wide permission definitions",
    }),
  pendingComponent: Loading,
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
