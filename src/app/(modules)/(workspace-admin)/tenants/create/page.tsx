import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const CreateTenantView = dynamic(() =>
  import("@modules/identity/tenants/src/presentation/views/CreateTenantView").then((m) => ({
    default: m.CreateTenantView,
  })),
);

export const metadata: Metadata = {
  title: "Create Tenant",
  description: "Provision a new tenant organization on the SCRIPE platform",
};

export default function CreateTenantPage() {
  return (
    <ModuleErrorBoundary moduleName="tenant.createTitle">
      <CreateTenantView />
    </ModuleErrorBoundary>
  );
}
