import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-finance/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { Suspense } from "react";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinancePaymentsView } from "@modules/finance";

export const Route = createFileRoute("/_modules/(finance)/finance/payments")({
  component: FinancePaymentsPage,
  head: () =>
    routeHead({
      title: "Payments | Finance | SCRIPE",
      description:
        "Record payments, allocate or refund at invoice-line granularity, and audit timelines.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FinancePaymentsPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.payments.title">
      <Suspense fallback={<DetailPageSkeleton kpiCount={3} rows={5} showSidePanel={false} />}>
        <FinancePaymentsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
