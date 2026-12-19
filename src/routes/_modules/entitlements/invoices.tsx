import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { InvoiceListView } from "@modules/entitlements/billing";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/invoices")({
  component: InvoicesPage,
  head: () =>
    routeHead({
      title: "Invoices",
      description: "View and manage billing invoices",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function InvoicesPage() {
  return (
    <ModuleErrorBoundary moduleName="billing.invoices">
      <InvoiceListView />
    </ModuleErrorBoundary>
  );
}
