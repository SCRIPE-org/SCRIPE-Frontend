import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ReceivablesView } from "@modules/venue/money/src/presentation/views/ReceivablesView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/money/receivables")({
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
