import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantStripeConnectView } from "@modules/entitlements/stripe-connect";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/my-stripe-account")({
  component: MyStripeAccountPage,
  head: () =>
    routeHead({
      title: "My Payment Account",
      description:
        "Manage your payment gateway account — set up payouts, view status, and access your dashboard.",
    }),
  pendingComponent: Loading,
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
