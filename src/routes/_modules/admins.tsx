import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { AdminsView } from "@modules/identity/admin";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/admins")({
  component: AdminsPage,
  head: () =>
    routeHead({
      title: "Admins",
      description: "Manage system administrators and their access levels",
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
