import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantAnalyticsView } from "@modules/monitoring/analytics";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/analytics/")({
  component: AnalyticsPage,
  head: () =>
    routeHead({
      title: "Tenant Analytics",
      description: "Performance metrics and comparison across tenants",
    }),
  pendingComponent: Loading,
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
