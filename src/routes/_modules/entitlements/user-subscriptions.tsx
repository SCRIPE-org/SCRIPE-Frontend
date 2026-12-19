import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { UserSubscriptionsView } from "@modules/entitlements/user-subscriptions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/user-subscriptions")({
  component: UserSubscriptionsPage,
  head: () =>
    routeHead({
      title: "User Subscriptions",
      description: "Manage user subscriptions to tenant plans",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function UserSubscriptionsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.userSubscriptions.title">
      <UserSubscriptionsView />
    </ModuleErrorBoundary>
  );
}
