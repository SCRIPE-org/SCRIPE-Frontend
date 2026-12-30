import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantsView } from "@modules/identity/tenants";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/tenants/")({
  component: TenantsPage,
  head: () =>
    routeHead({
      title: "Tenants",
      description: "Manage tenant organizations and their configurations",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantsPage() {
  return (
    <ModuleErrorBoundary moduleName="tenant.title">
      <TenantsView />
    </ModuleErrorBoundary>
  );
}
