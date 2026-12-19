import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { UserGroupDetailView } from "@modules/identity/user-groups/src/presentation/views/UserGroupDetailView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/user-groups/$id")({
  component: UserGroupDetailPage,
  head: () =>
    routeHead({
      title: "User Group Detail",
      description: "View and manage user group details, members, roles, and restrictions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function UserGroupDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="userGroups.detailTitle">
      <UserGroupDetailView groupId={id} />
    </ModuleErrorBoundary>
  );
}
