import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantsView } from "@modules/identity/tenants";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/tenants/")({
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
