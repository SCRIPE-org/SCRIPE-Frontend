import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DashboardOverviewPending from "@/shell/modules/pending/DashboardOverviewPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceOverviewView } from "@modules/finance";

export const Route = createFileRoute("/_modules/(finance)/finance/")({
  component: FinanceOverviewPage,
  head: () =>
    routeHead({
      title: "Finance | SCRIPE",
      description:
        "Sovereign commercial receivables, payments, and branch-scoped financial telemetry.",
    }),
  pendingComponent: DashboardOverviewPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function FinanceOverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.overview.title">
      <FinanceOverviewView />
    </ModuleErrorBoundary>
  );
}
