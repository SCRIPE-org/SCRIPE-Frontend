import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantAnalyticsView } from "@modules/monitoring/analytics";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/analytics/")({
  component: AnalyticsPage,
  head: () =>
    routeHead({
      title: "Tenant Analytics",
      description: "Performance metrics and comparison across tenants",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AnalyticsPage() {
  return (
    <ModuleErrorBoundary moduleName="tenantAnalytics.title">
      <TenantAnalyticsView />
    </ModuleErrorBoundary>
  );
}
