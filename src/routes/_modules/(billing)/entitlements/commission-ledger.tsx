import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { CommissionLedgerView } from "@modules/entitlements/commission-ledger";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/commission-ledger")({
  component: CommissionLedgerPage,
  head: () =>
    routeHead({
      title: "Commission Ledger",
      description: "View platform-wide commissions and manage invoices",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function CommissionLedgerPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissionLedger.title">
      <CommissionLedgerView />
    </ModuleErrorBoundary>
  );
}
