import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-venue)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueReportsView } from "@modules/venue/reports/src/presentation/views/VenueReportsView";

export const Route = createFileRoute("/_modules/_workspace-venue/venue/reports")({
  component: VenueReportsPage,
  head: () =>
    routeHead({
      title: "Reports & Analytics | Venue",
      description:
        "Operational metrics, revenue performance, and executive reports for your venue.",
    }),
  pendingComponent: Loading,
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
