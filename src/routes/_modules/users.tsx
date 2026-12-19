import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
