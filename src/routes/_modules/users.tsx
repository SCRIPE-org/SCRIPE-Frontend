import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { AdminsView } from "@modules/identity/admin";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/users")({
  component: AdminsPage,
  head: () =>
    routeHead({
      title: "Users",
      description: "Manage operational users and their access levels",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AdminsPage() {
  return (
    <ModuleErrorBoundary moduleName="admin.title">
      <AdminsView />
    </ModuleErrorBoundary>
  );
}
