import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CommissionLedgerView } from "@modules/entitlements/commission-ledger";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/commission-ledger")({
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
