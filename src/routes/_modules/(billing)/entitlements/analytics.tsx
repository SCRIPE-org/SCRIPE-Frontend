import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { AnalyticsView } from "@modules/entitlements/analytics";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/analytics")({
  component: AnalyticsPage,
  head: () =>
    routeHead({
      title: "Revenue Analytics",
      description: "Monitor MRR, retention, LTV, forecasts, and tenant health scores",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AnalyticsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.analytics.title">
      <AnalyticsView />
    </ModuleErrorBoundary>
  );
}
