import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CustomerAccountSubscriptionsView } from "@modules/entitlements/customer-account-subscriptions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute(
  "/_modules/(billing)/entitlements/customer-account-subscriptions",
)({
  component: CustomerAccountSubscriptionsPage,
  head: () =>
    routeHead({
      title: "Customer Account Subscriptions",
      description: "Manage customer account subscriptions to tenant plans",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CustomerAccountSubscriptionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.customerAccountSubscriptions.title">
      <CustomerAccountSubscriptionsView />
    </ModuleErrorBoundary>
  );
}
