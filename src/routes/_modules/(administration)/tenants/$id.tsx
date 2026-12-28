import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import DetailRecordPending from "@/shell/modules/pending/DetailRecordPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TenantDetailPage } from "@modules/identity/tenants/src/presentation/views/TenantDetailPage";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/tenants/$id")({
  component: TenantPage,
  head: () =>
    routeHead({
      title: "Tenant Details",
      description: "View and manage tenant settings, roles, and permissions",
    }),
  pendingComponent: DetailRecordPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function TenantPage() {
  const { id } = Route.useParams();
  return (
    <ModuleErrorBoundary moduleName="tenant.detailTitle">
      <TenantDetailPage tenantId={id} />
    </ModuleErrorBoundary>
  );
}
