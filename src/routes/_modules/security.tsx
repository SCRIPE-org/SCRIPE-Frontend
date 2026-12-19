import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { SecurityDashboardView } from "@modules/monitoring/security";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/security")({
  component: SecurityPage,
  head: () =>
    routeHead({
      title: "Security",
      description:
        "Monitor authentication posture, active access, and security activity across the SCRIPE platform.",
    }),
  pendingComponent: Loading,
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
