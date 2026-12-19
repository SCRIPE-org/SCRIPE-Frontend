import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";

const BillingHubView = dynamic(() =>
  import("@modules/entitlements/billing-hub").then((m) => ({ default: m.BillingHubView })),
);

export const metadata: Metadata = {
  title: "Billing & Plans Hub",
  description: "Manage revenue dashboard, subscriptions, stripe connect, plans, and gateways.",
};

export default function BillingHubPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.hub.title">
      <Suspense fallback={<ModulesLoadingSkeleton />}>
        <BillingHubView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
