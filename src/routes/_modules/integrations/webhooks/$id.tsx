import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { WebhookDetailView } from "@modules/integrations/webhooks";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/integrations/webhooks/$id")({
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
