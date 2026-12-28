import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { SubscriptionsView } from "@modules/entitlements/subscriptions";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/subscriptions/$tenantId")({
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
