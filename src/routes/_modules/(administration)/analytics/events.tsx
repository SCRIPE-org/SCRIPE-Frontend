import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Analytics Event Stream Page
 *
 * Read-only operator view over the Analytics Event Foundation.
 *
 * Events are written in-process by IAnalyticsRecorder from other modules —
 * they are never user-authored. This page shows the operator-facing read
 * surface: the append-only metric-event stream and its daily projection.
 *
 * Permission required: analytics-events.view
 * API:  GET /api/v1/analytics/events
 *       GET /api/v1/analytics/daily-metrics
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AnalyticsEventStreamView } from "@modules/analytics/events";

export const Route = createFileRoute("/_modules/(administration)/analytics/events")({
  component: AnalyticsEventsPage,
  head: () =>
    routeHead({
      title: "Analytics Event Stream",
      description:
        "Read-only view of the metric-event stream recorded by the SCRIPE Analytics Event Foundation",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function AnalyticsEventsPage() {
  return (
    <ModuleErrorBoundary moduleName="events.title">
      <AnalyticsEventStreamView />
    </ModuleErrorBoundary>
  );
}
