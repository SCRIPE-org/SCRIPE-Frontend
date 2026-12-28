import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { UserGroupsView } from "@modules/identity/user-groups/src/presentation/views/UserGroupsView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/user-groups/")({
  component: UserGroupsPage,
  head: () =>
    routeHead({
      title: "User Groups",
      description: "Manage user groups for batch role and restriction assignment",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function UserGroupsPage() {
  return (
    <ModuleErrorBoundary moduleName="userGroups.title">
      <UserGroupsView />
    </ModuleErrorBoundary>
  );
}
