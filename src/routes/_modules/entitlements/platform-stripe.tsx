import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { PlatformStripeDashboardView } from "@modules/entitlements/platform-stripe";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/platform-stripe")({
  component: PlatformStripePage,
  head: () =>
    routeHead({
      title: "Platform Stripe",
      description: "View your platform Stripe account details, balances, transactions, and payouts",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PlatformStripePage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.platformStripe.title">
      <PlatformStripeDashboardView />
    </ModuleErrorBoundary>
  );
}
