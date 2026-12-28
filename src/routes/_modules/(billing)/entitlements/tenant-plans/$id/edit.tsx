import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPlanEditWizardView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/tenant-plans/$id/edit")({
  component: EditTenantPlanPage,
  head: () =>
    routeHead({
      title: "Edit Tenant Plan",
      description: "Update plan details, pricing, features, and settings",
    }),
  pendingComponent: ComposerFormPending,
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
