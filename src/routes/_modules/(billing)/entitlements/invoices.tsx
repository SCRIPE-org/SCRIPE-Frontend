import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { InvoiceListView } from "@modules/entitlements/billing";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/invoices")({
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
