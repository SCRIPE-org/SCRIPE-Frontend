import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CreateTenantView } from "@modules/identity/tenants/src/presentation/views/CreateTenantView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/tenants/create")({
  component: CreateTenantPage,
  head: () =>
    routeHead({
      title: "Create Tenant",
      description: "Provision a new tenant organization on the SCRIPE platform",
    }),
  pendingComponent: ComposerFormPending,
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
