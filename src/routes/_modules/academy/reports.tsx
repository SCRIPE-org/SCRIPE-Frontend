import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AcademyReportsView } from "@modules/academy/analytics-reports/src/presentation/views/AcademyReportsView";

export const Route = createFileRoute("/_modules/academy/reports")({
  component: ReportsPage,
  head: () =>
    routeHead({
      title: "Academy Dashboards & Reports",
      description:
        "Operational analytics, unique athlete metrics, training group fill rate, and governed exports.",
    }),
  pendingComponent: Loading,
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
