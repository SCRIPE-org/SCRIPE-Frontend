import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { UserGroupsView } from "@modules/identity/user-groups/src/presentation/views/UserGroupsView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/user-groups/")({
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
