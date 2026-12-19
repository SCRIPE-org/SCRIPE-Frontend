import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantAnalyticsView = dynamic(() =>
  import("@modules/monitoring/analytics").then((m) => ({ default: m.TenantAnalyticsView })),
);

export const metadata: Metadata = {
  title: "Tenant Analytics",
  description: "Performance metrics and comparison across tenants",
};

export default function AnalyticsPage() {
  return (
    <ModuleErrorBoundary moduleName="tenantAnalytics.title">
      <TenantAnalyticsView />
    </ModuleErrorBoundary>
  );
}
