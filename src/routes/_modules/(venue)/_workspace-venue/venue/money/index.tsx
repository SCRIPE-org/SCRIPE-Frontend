import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MoneyLandingView } from "@modules/venue/money/src/presentation/views/MoneyLandingView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/money/")({
  component: MoneyPage,
  head: () =>
    routeHead({
      title: "Money | SCRIPE Venue",
      description: "Authoritative financial receivables and manual payment tracking.",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MoneyPage() {
  return (
    <ModuleErrorBoundary moduleName="money.landing.title">
      <MoneyLandingView />
    </ModuleErrorBoundary>
  );
}
