import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPaymentGatewaysView } from "@modules/entitlements/tenant-gateways";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/my-payment-methods")({
  component: MyPaymentMethodsPage,
  head: () =>
    routeHead({
      title: "My Payment Methods",
      description: "Configure and manage your tenant's payment gateway integrations",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MyPaymentMethodsPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantGateways.title">
      <TenantPaymentGatewaysView />
    </ModuleErrorBoundary>
  );
}
