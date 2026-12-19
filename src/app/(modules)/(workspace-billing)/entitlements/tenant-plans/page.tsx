import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantPlansView = dynamic(() =>
  import("@modules/entitlements/tenant-plans").then((m) => ({ default: m.TenantPlansView })),
);

export const metadata: Metadata = {
  title: "Tenant Plans",
  description: "Create and manage pricing plans for your end-users",
};

export default function TenantPlansPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.title">
      <TenantPlansView />
    </ModuleErrorBoundary>
  );
}
