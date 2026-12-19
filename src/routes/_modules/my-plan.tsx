import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { MyUserSubscriptionView } from "@modules/entitlements/user-subscriptions/src/presentation/views/MyUserSubscriptionView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/my-plan")({
  component: MyPlanPage,
  head: () =>
    routeHead({
      title: "My Plan",
      description: "View and manage your own subscription plan, features, and billing",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MyPlanPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.mySubscription.title">
      <MyUserSubscriptionView />
    </ModuleErrorBoundary>
  );
}
