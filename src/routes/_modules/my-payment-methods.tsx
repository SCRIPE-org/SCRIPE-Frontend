import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPaymentGatewaysView } from "@modules/entitlements/tenant-gateways";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/my-payment-methods")({
  component: MyPaymentMethodsPage,
  head: () =>
    routeHead({
      title: "My Payment Methods",
      description: "Configure and manage your tenant's payment gateway integrations",
    }),
  pendingComponent: Loading,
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
