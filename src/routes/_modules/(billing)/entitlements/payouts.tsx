import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PayoutsView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/payouts")({
  component: PayoutsPage,
  head: () =>
    routeHead({
      title: "Payouts",
      description: "View your payout account status, commission history, and lifetime earnings",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PayoutsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.stripeConnect.payoutsTitle">
      <PayoutsView />
    </ModuleErrorBoundary>
  );
}
