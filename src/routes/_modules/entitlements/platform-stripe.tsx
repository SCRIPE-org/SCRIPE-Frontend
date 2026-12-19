import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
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
