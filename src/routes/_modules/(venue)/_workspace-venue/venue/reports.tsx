import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueReportsView } from "@modules/venue/reports/src/presentation/views/VenueReportsView";

export const Route = createFileRoute("/_modules/(venue)/_workspace-venue/venue/reports")({
  component: VenueReportsPage,
  head: () =>
    routeHead({
      title: "Reports & Analytics | Venue",
      description:
        "Operational metrics, revenue performance, and executive reports for your venue.",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function VenueReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="venue.reports">
      <Suspense fallback={<ModulesLoadingSkeleton />}>
        <VenueReportsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
