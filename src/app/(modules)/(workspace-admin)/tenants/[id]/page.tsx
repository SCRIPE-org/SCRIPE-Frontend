import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantDetailPage = dynamic(() =>
  import("@modules/identity/tenants/src/presentation/views/TenantDetailPage").then((m) => ({
    default: m.TenantDetailPage,
  })),
);

export const metadata: Metadata = {
  title: "Tenant Details",
  description: "View and manage tenant settings, roles, and permissions",
};

interface TenantPageProps {
  params: { id: string };
}

export default function TenantPage({ params }: TenantPageProps) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="tenant.detailTitle">
      <TenantDetailPage tenantId={id} />
    </ModuleErrorBoundary>
  );
}
