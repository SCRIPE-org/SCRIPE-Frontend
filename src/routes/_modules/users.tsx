import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { UsersView } from "@modules/identity/users/src/presentation/views/UsersView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/users")({
  component: UsersPage,
  head: () =>
    routeHead({
      title: "Users",
      description: "Manage client user accounts and their access within tenants",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function UsersPage() {
  return (
    <ModuleErrorBoundary moduleName="users.title">
      <UsersView />
    </ModuleErrorBoundary>
  );
}
