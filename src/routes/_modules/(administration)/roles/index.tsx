import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { RolesView } from "@modules/identity/roles";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/roles/")({
  component: RolesPage,
  head: () =>
    routeHead({
      title: "Roles",
      description: "Configure roles and their associated permissions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function RolesPage() {
  return (
    <ModuleErrorBoundary moduleName="roles.title">
      <RolesView />
    </ModuleErrorBoundary>
  );
}
