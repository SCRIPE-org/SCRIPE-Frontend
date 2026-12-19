import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CreateTenantView } from "@modules/identity/tenants/src/presentation/views/CreateTenantView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/tenants/create")({
  component: CreateTenantPage,
  head: () =>
    routeHead({
      title: "Create Tenant",
      description: "Provision a new tenant organization on the SCRIPE platform",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CreateTenantPage() {
  return (
    <ModuleErrorBoundary moduleName="tenant.createTitle">
      <CreateTenantView />
    </ModuleErrorBoundary>
  );
}
