import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { PlatformHealthView } from "@modules/monitoring/platform-health";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/platform-health")({
  component: PlatformHealthPage,
  head: () =>
    routeHead({
      title: "Platform Health & Observability",
      description:
        "Real-time CLR runtime telemetry, infrastructure latencies, and registered modules",
    }),
  pendingComponent: Loading,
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
