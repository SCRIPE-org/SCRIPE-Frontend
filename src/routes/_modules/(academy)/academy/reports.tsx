import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyReportsView } from "@modules/academy/analytics-reports/src/presentation/views/AcademyReportsView";

export const Route = createFileRoute("/_modules/(academy)/academy/reports")({
  component: ReportsPage,
  head: () =>
    routeHead({
      title: "Academy Dashboards & Reports",
      description:
        "Operational analytics, unique athlete metrics, training group fill rate, and governed exports.",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="academy.reports">
      <AcademyReportsView />
    </ModuleErrorBoundary>
  );
}
