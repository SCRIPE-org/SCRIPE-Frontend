import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { WebhookDetailView } from "@modules/integrations/webhooks";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/webhooks/$id")({
  component: WebhookDetailPage,
  head: () =>
    routeHead({
      title: "Webhook Details",
      description: "View webhook subscription details and delivery history",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function WebhookDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="webhooks.detailTitle">
      <WebhookDetailView webhookId={id} />
    </ModuleErrorBoundary>
  );
}
