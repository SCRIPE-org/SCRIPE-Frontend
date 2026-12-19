import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const AnalyticsView = dynamic(() =>
  import("@modules/entitlements/analytics").then((m) => ({
    default: m.AnalyticsView,
  })),
);

export const metadata: Metadata = {
  title: "Revenue Analytics",
  description: "Monitor MRR, retention, LTV, forecasts, and tenant health scores",
};

export default function AnalyticsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.analytics.title">
      <AnalyticsView />
    </ModuleErrorBoundary>
  );
}
