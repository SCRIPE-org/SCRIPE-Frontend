import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import RoleDetailView from "@modules/identity/roles/src/presentation/views/RoleDetailView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/roles/$id")({
  component: RolePage,
  head: () =>
    routeHead({
      title: "Role Details",
      description: "View and manage role permissions and settings",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RolePage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="roles.roleDetails">
      <RoleDetailView roleId={id} />
    </ModuleErrorBoundary>
  );
}
