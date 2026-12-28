import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-venue/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PaymentsView } from "@modules/venue/money/src/presentation/views/PaymentsView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/money/payments")({
  component: PaymentsPage,
  head: () =>
    routeHead({
      title: "Payments | SCRIPE Venue",
      description: "Track and manage venue payment transactions, receipts, and cash flow.",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PaymentsPage() {
  return (
    <ModuleErrorBoundary moduleName="money.payments.title">
      <PaymentsView />
    </ModuleErrorBoundary>
  );
}
