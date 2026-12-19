import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantPlanDetailView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/tenant-plans/$id/")({
  component: TenantPlanDetailPage,
  head: () =>
    routeHead({
      title: "Plan Details",
      description: "Manage plan features, pricing, versions, and promotions",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantPlanDetailPage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.detailTitle">
      <TenantPlanDetailView planId={id} />
    </ModuleErrorBoundary>
  );
}
