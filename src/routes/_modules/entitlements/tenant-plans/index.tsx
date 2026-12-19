import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPlansView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-plans/")({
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
