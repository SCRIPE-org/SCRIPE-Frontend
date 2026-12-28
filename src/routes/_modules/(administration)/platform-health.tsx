import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PlatformHealthView } from "@modules/monitoring/platform-health";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/platform-health")({
  component: PlatformHealthPage,
  head: () =>
    routeHead({
      title: "Platform Health & Observability",
      description:
        "Real-time CLR runtime telemetry, infrastructure latencies, and registered modules",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PlatformHealthPage() {
  return (
    <ModuleErrorBoundary moduleName="platformHealth.title">
      <PlatformHealthView />
    </ModuleErrorBoundary>
  );
}
