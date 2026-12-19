import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { OverridesView } from "@modules/entitlements/overrides";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/overrides/$tenantId")({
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
