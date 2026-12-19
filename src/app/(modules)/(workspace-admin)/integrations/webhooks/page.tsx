import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const WebhooksView = dynamic(() =>
  import("@modules/integrations/webhooks").then((m) => ({ default: m.WebhooksView })),
);

export const metadata: Metadata = {
  title: "Webhooks",
  description: "Manage webhook subscriptions and delivery monitoring",
};

export default function WebhooksPage() {
  return (
    <ModuleErrorBoundary moduleName="webhooks.title">
      <WebhooksView />
    </ModuleErrorBoundary>
  );
}
