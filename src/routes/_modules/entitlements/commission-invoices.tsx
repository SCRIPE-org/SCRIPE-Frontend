import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { CommissionInvoicesView } from "@modules/entitlements/commission-ledger";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/commission-invoices")({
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
