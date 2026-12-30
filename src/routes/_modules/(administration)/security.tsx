import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import AnalyticsPending from "@/shell/modules/pending/AnalyticsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { SecurityDashboardView } from "@modules/monitoring/security";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/security")({
  component: SecurityPage,
  head: () =>
    routeHead({
      title: "Security",
      description:
        "Monitor authentication posture, active access, and security activity across the SCRIPE platform.",
    }),
  pendingComponent: AnalyticsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SecurityPage() {
  return (
    <ModuleErrorBoundary moduleName="security.title">
      <SecurityDashboardView />
    </ModuleErrorBoundary>
  );
}
