import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PaymentsView } from "@modules/venue/money/src/presentation/views/PaymentsView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/money/payments")({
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
