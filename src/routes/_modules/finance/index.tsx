import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-finance)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
