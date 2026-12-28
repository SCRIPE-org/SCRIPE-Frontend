import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { UserGroupDetailView } from "@modules/identity/user-groups/src/presentation/views/UserGroupDetailView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/user-groups/$id")({
  component: UserGroupDetailPage,
  head: () =>
    routeHead({
      title: "User Group Detail",
      description: "View and manage user group details, members, roles, and restrictions",
    }),
  pendingComponent: DetailRecordPending,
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
