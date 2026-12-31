import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { WebhookEditView } from "@modules/integrations/webhooks";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/integrations/webhooks/$id_/edit")({
  component: WebhookEditPage,
  head: () =>
    routeHead({
      title: "Edit Webhook",
      description: "Update webhook endpoint settings, events, retry policy, and ownership",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function WebhookEditPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="webhooks.flagship.edit.title">
      <WebhookEditView webhookId={id} />
    </ModuleErrorBoundary>
  );
}
