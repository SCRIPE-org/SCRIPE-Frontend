import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { RolesView } from "@modules/identity/roles";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/roles/")({
  component: RolesPage,
  head: () =>
    routeHead({
      title: "Roles",
      description: "Configure roles and their associated permissions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RolesPage() {
  return (
    <ModuleErrorBoundary moduleName="roles.title">
      <RolesView />
    </ModuleErrorBoundary>
  );
}
