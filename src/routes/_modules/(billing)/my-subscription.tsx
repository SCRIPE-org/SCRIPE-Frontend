import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CurrentTenantSubscriptionView } from "@modules/entitlements/customer-account-subscriptions/src/presentation/views/CurrentTenantSubscriptionView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/my-subscription")({
  component: MySubscriptionPage,
  head: () =>
    routeHead({
      title: "My Subscription",
      description: "View and manage your current subscription plan, billing details, and usage",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MySubscriptionPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.mySubscription.title">
      <CurrentTenantSubscriptionView />
    </ModuleErrorBoundary>
  );
}
