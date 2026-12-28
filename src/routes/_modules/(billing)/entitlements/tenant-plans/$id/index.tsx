import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantPlanDetailView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/tenant-plans/$id/")({
  component: TenantPlanDetailPage,
  head: () =>
    routeHead({
      title: "Plan Details",
      description: "Manage plan features, pricing, versions, and promotions",
    }),
  pendingComponent: DetailRecordPending,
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
