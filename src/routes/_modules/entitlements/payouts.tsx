import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { PayoutsView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/payouts")({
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
