import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-finance)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceReceivablesView } from "@modules/finance";

export const Route = createFileRoute("/_modules/finance/receivables")({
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
