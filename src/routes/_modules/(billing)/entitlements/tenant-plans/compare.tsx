import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPlanComparisonView } from "@modules/entitlements/tenant-plans/src/presentation/views/TenantPlanComparisonView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/tenant-plans/compare")({
  component: TenantPlanComparePage,
  head: () =>
    routeHead({
      title: "Compare Tenant Plans",
      description: "Side-by-side comparison of tenant plans and their feature sets",
    }),
  pendingComponent: DetailRecordPending,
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
