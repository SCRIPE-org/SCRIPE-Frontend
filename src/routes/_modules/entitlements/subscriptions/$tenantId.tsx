import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { SubscriptionsView } from "@modules/entitlements/subscriptions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/subscriptions/$tenantId")({
  component: SubscriptionsPage,
  head: () =>
    routeHead({
      title: "Subscriptions",
      description: "Manage tenant edition subscriptions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SubscriptionsPage() {
  const { tenantId } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entSubscriptions.title">
      <SubscriptionsView tenantId={tenantId} />
    </ModuleErrorBoundary>
  );
}
