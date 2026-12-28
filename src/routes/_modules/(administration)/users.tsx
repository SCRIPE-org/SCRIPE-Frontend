import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { UsersView } from "@modules/identity/users";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/users")({
  component: UsersPage,
  head: () =>
    routeHead({
      title: "Users",
      description: "Manage operational users and their access.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function UsersPage() {
  return (
    <ModuleErrorBoundary moduleName="nav.users">
      <UsersView />
    </ModuleErrorBoundary>
  );
}
