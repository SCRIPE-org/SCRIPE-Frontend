import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPlansView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/tenant-plans/")({
  component: TenantPlansPage,
  head: () =>
    routeHead({
      title: "Tenant Plans",
      description: "Create and manage pricing plans for your end-users",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantPlansPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.title">
      <TenantPlansView />
    </ModuleErrorBoundary>
  );
}
