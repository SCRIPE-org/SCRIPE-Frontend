import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantStripeConnectView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/my-stripe-account")({
  component: MyStripeAccountPage,
  head: () =>
    routeHead({
      title: "My Payment Account",
      description:
        "Manage your payment gateway account — set up payouts, view status, and access your dashboard.",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MyStripeAccountPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantConnect.pageTitle">
      <TenantStripeConnectView />
    </ModuleErrorBoundary>
  );
}
