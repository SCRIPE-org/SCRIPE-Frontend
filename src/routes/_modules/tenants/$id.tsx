import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TenantDetailPage } from "@modules/identity/tenants/src/presentation/views/TenantDetailPage";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/tenants/$id")({
  component: TenantPage,
  head: () =>
    routeHead({
      title: "Tenant Details",
      description: "View and manage tenant settings, roles, and permissions",
    }),
  pendingComponent: Loading,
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
