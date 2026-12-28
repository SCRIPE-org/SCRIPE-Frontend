import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-finance/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceReceivablesView } from "@modules/finance";

export const Route = createFileRoute("/_modules/(finance)/finance/receivables")({
  component: FinanceReceivablesPage,
  head: () =>
    routeHead({
      title: "Receivables | Finance | SCRIPE",
      description: "Branch-scoped receivables, consolidated invoices, and manual invoice issuance.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FinanceReceivablesPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.receivables.title">
      <FinanceReceivablesView />
    </ModuleErrorBoundary>
  );
}
