import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CurrentTenantSubscriptionView } from "@modules/entitlements/user-subscriptions/src/presentation/views/CurrentTenantSubscriptionView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/my-subscription")({
  component: MySubscriptionPage,
  head: () =>
    routeHead({
      title: "My Subscription",
      description: "View and manage your current subscription plan, billing details, and usage",
    }),
  pendingComponent: Loading,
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
