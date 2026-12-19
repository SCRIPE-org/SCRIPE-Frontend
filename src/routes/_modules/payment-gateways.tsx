import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { PaymentGatewaySettingsView } from "@modules/entitlements/payment-gateways";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/payment-gateways")({
  component: PaymentGatewaysPage,
  head: () =>
    routeHead({
      title: "Payment Gateways",
      description: "Configure platform-level payment gateway integrations for all tenants",
    }),
  pendingComponent: Loading,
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
