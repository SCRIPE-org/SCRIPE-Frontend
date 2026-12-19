import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const WebhookDetailView = dynamic(() =>
  import("@modules/integrations/webhooks").then((m) => ({ default: m.WebhookDetailView })),
);

export const metadata: Metadata = {
  title: "Webhook Details",
  description: "View webhook subscription details and delivery history",
};

interface Props {
  params: { id: string };
}

export default function WebhookDetailPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="webhooks.detailTitle">
      <WebhookDetailView webhookId={id} />
    </ModuleErrorBoundary>
  );
}
