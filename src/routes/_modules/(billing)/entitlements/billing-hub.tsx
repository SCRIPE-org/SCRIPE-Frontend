import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { BillingHubView } from "@modules/entitlements/billing-hub";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";

export const Route = createFileRoute("/_modules/(billing)/entitlements/billing-hub")({
  component: BillingHubPage,
  head: () =>
    routeHead({
      title: "Billing & Plans Hub",
      description: "Manage revenue dashboard, subscriptions, stripe connect, plans, and gateways.",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function BillingHubPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.hub.title">
      <Suspense fallback={<ModulesLoadingSkeleton />}>
        <BillingHubView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
