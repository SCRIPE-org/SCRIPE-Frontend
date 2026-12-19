import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { MyUserSubscriptionView } from "@modules/entitlements/user-subscriptions/src/presentation/views/MyUserSubscriptionView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/my-plan")({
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
      <MyUserSubscriptionView />
    </ModuleErrorBoundary>
  );
}
