import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantStripeConnectView = dynamic(() =>
  import("@modules/entitlements/stripe-connect").then((m) => ({
    default: m.TenantStripeConnectView,
  })),
);

export const metadata: Metadata = {
  title: "My Payment Account",
  description:
    "Manage your payment gateway account — set up payouts, view status, and access your dashboard.",
};

export default function MyStripeAccountPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantConnect.pageTitle">
      <TenantStripeConnectView />
    </ModuleErrorBoundary>
  );
}
