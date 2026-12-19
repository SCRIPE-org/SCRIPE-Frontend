import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { BillingHubView } from "@modules/entitlements/billing-hub";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";

export const Route = createFileRoute("/_modules/entitlements/billing-hub")({
  component: BillingHubPage,
  head: () =>
    routeHead({
      title: "Billing & Plans Hub",
      description: "Manage revenue dashboard, subscriptions, stripe connect, plans, and gateways.",
    }),
  pendingComponent: Loading,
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
