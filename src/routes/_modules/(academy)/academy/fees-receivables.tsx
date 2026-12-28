import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyFeesReceivablesView } from "@modules/academy/fees-receivables/src/presentation/views/AcademyFeesReceivablesView";

export const Route = createFileRoute("/_modules/(academy)/academy/fees-receivables")({
  component: FeesReceivablesPage,
  head: () =>
    routeHead({
      title: "Academy Fees & Receivables",
      description:
        "Inspect authoritative finance-owned invoices, receipts, and receivables reconciliation.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FeesReceivablesPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.fees-receivables">
      <AcademyFeesReceivablesView />
    </ModuleErrorBoundary>
  );
}
