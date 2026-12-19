import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import RoleDetailView from "@modules/identity/roles/src/presentation/views/RoleDetailView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/roles/$id")({
  component: RolePage,
  head: () =>
    routeHead({
      title: "Role Details",
      description: "View and manage role permissions and settings",
    }),
  pendingComponent: Loading,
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
