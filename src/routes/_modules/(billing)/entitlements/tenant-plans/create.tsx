import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPlanWizardView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/tenant-plans/create")({
  component: CreateTenantPlanPage,
  head: () =>
    routeHead({
      title: "Create Tenant Plan",
    }),
  pendingComponent: ComposerFormPending,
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
