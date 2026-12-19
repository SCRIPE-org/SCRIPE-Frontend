import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPlanEditWizardView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-plans/$id/edit")({
  component: EditTenantPlanPage,
  head: () =>
    routeHead({
      title: "Edit Tenant Plan",
      description: "Update plan details, pricing, features, and settings",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditTenantPlanPage() {
  const params = Route.useParams();
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.edit">
      <TenantPlanEditWizardView planId={id} />
    </ModuleErrorBoundary>
  );
}
