import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PaymentGatewaySettingsView } from "@modules/entitlements/payment-gateways";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/payment-gateways")({
  component: PaymentGatewaysPage,
  head: () =>
    routeHead({
      title: "Payment Gateways",
      description: "Configure platform-level payment gateway integrations for all tenants",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PaymentGatewaysPage() {
  return (
    <ModuleErrorBoundary moduleName="billing.gateways.title">
      <PaymentGatewaySettingsView />
    </ModuleErrorBoundary>
  );
}
