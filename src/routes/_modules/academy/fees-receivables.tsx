import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyFeesReceivablesView } from "@modules/academy/fees-receivables/src/presentation/views/AcademyFeesReceivablesView";

export const Route = createFileRoute("/_modules/academy/fees-receivables")({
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
