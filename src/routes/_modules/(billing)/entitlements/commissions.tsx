import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CommissionDashboardView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/commissions")({
  component: CommissionsPage,
  head: () =>
    routeHead({
      title: "Commission Dashboard",
      description: "Platform-wide commission revenue analytics and per-tenant breakdown",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CommissionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissions.title">
      <CommissionDashboardView />
    </ModuleErrorBoundary>
  );
}
