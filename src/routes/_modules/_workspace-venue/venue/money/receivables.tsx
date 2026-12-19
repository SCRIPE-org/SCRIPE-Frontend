import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ReceivablesView } from "@modules/venue/money/src/presentation/views/ReceivablesView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/money/receivables")({
  component: ReceivablesPage,
  head: () =>
    routeHead({
      title: "Receivables | SCRIPE Venue",
      description: "Monitor outstanding balances, invoices, customer credit, and debt aging.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ReceivablesPage() {
  return (
    <ModuleErrorBoundary moduleName="money.receivables.title">
      <ReceivablesView />
    </ModuleErrorBoundary>
  );
}
