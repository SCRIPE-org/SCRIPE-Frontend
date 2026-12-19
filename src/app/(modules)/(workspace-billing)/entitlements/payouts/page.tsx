import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const PayoutsView = dynamic(() =>
  import("@modules/entitlements/stripe-connect").then((m) => ({ default: m.PayoutsView })),
);

export const metadata: Metadata = {
  title: "Payouts",
  description: "View your payout account status, commission history, and lifetime earnings",
};

export default function PayoutsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.stripeConnect.payoutsTitle">
      <PayoutsView />
    </ModuleErrorBoundary>
  );
}
