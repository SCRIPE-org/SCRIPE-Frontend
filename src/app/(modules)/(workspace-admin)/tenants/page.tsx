import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const TenantsView = dynamic(() =>
  import("@modules/identity/tenants").then((m) => ({ default: m.TenantsView })),
);

export const metadata: Metadata = {
  title: "Tenants",
  description: "Manage tenant organizations and their configurations",
};

export default function TenantsPage() {
  return (
    <ModuleErrorBoundary moduleName="tenant.title">
      <TenantsView />
    </ModuleErrorBoundary>
  );
}
