import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-finance/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceOverviewView } from "@modules/finance";

export const Route = createFileRoute("/_modules/finance/")({
  component: FinanceOverviewPage,
  head: () =>
    routeHead({
      title: "Finance | SCRIPE",
      description:
        "Sovereign commercial receivables, payments, and branch-scoped financial telemetry.",
    }),
  pendingComponent: Loading,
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
