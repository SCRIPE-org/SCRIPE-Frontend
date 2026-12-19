import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPlanWizardView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-plans/create")({
  component: CreateTenantPlanPage,
  head: () =>
    routeHead({
      title: "Create Tenant Plan",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CreateTenantPlanPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.create">
      <TenantPlanWizardView />
    </ModuleErrorBoundary>
  );
}
