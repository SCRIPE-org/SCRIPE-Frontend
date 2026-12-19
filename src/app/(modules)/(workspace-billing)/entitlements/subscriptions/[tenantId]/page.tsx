import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const SubscriptionsView = dynamic(() =>
  import("@modules/entitlements/subscriptions").then((m) => ({ default: m.SubscriptionsView })),
);

export const metadata: Metadata = {
  title: "Subscriptions",
  description: "Manage tenant edition subscriptions",
};

interface Props {
  params: { tenantId: string };
}

export default function SubscriptionsPage({ params }: Props) {
  const { tenantId } = params;

  return (
    <ModuleErrorBoundary moduleName="entSubscriptions.title">
      <SubscriptionsView tenantId={tenantId} />
    </ModuleErrorBoundary>
  );
}
