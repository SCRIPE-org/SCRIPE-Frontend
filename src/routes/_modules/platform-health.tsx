import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
