import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPlanComparisonView } from "@modules/entitlements/tenant-plans/src/presentation/views/TenantPlanComparisonView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-plans/compare")({
  component: TenantPlanComparePage,
  head: () =>
    routeHead({
      title: "Compare Tenant Plans",
      description: "Side-by-side comparison of tenant plans and their feature sets",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantPlanComparePage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.comparison.heroTitle">
      <TenantPlanComparisonView />
    </ModuleErrorBoundary>
  );
}
