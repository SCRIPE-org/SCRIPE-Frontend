import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { WebhooksView } from "@modules/integrations/webhooks";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/integrations/webhooks/")({
  component: WebhooksPage,
  head: () =>
    routeHead({
      title: "Webhooks",
      description: "Manage webhook subscriptions and delivery monitoring",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function WebhooksPage() {
  return (
    <ModuleErrorBoundary moduleName="webhooks.title">
      <WebhooksView />
    </ModuleErrorBoundary>
  );
}
