import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantPlanComparisonView = dynamic(() =>
  import("@modules/entitlements/tenant-plans/src/presentation/views/TenantPlanComparisonView").then(
    (m) => ({
      default: m.TenantPlanComparisonView,
    }),
  ),
);

export const metadata: Metadata = {
  title: "Compare Tenant Plans",
  description: "Side-by-side comparison of tenant plans and their feature sets",
};

export default function TenantPlanComparePage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.comparison.heroTitle">
      <TenantPlanComparisonView />
    </ModuleErrorBoundary>
  );
}
