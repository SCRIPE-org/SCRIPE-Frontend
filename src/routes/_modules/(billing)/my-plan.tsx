import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { MyCustomerAccountSubscriptionView } from "@modules/entitlements/customer-account-subscriptions/src/presentation/views/MyCustomerAccountSubscriptionView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/my-plan")({
  component: MyPlanPage,
  head: () =>
    routeHead({
      title: "My Plan",
      description: "View and manage your own subscription plan, features, and billing",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MyPlanPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.mySubscription.title">
      <MyCustomerAccountSubscriptionView />
    </ModuleErrorBoundary>
  );
}
