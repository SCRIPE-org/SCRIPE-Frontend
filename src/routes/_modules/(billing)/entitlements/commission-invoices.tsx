import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CommissionInvoicesView } from "@modules/entitlements/commission-ledger";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/commission-invoices")({
  component: CommissionInvoicesPage,
  head: () =>
    routeHead({
      title: "Commission Invoices",
      description: "View your commission invoices charged by the platform.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CommissionInvoicesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissionLedger.invoicesTitle">
      <CommissionInvoicesView />
    </ModuleErrorBoundary>
  );
}
