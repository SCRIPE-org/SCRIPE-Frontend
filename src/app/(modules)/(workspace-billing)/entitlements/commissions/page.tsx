import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const CommissionDashboardView = dynamic(() =>
  import("@modules/entitlements/stripe-connect").then((m) => ({
    default: m.CommissionDashboardView,
  })),
);

export const metadata: Metadata = {
  title: "Commission Dashboard",
  description: "Platform-wide commission revenue analytics and per-tenant breakdown",
};

export default function CommissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissions.title">
      <CommissionDashboardView />
    </ModuleErrorBoundary>
  );
}
