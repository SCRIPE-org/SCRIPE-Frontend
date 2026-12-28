import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { WebhooksView } from "@modules/integrations/webhooks";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/webhooks/")({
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
