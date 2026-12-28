import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { OverridesView } from "@modules/entitlements/overrides";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/overrides/$tenantId")({
  component: OverridesPage,
  head: () =>
    routeHead({
      title: "Feature Overrides",
      description: "Manage per-tenant feature value overrides",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function OverridesPage() {
  const { tenantId } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entOverrides.overrides.title">
      <OverridesView tenantId={tenantId} />
    </ModuleErrorBoundary>
  );
}
