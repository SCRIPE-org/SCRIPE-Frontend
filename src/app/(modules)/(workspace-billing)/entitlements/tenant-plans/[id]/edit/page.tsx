import type { Metadata } from "@core/routing/metadata";
import { TenantPlanEditWizardView } from "@modules/entitlements/tenant-plans";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const metadata: Metadata = {
  title: "Edit Tenant Plan",
  description: "Update plan details, pricing, features, and settings",
};

interface Props {
  params: { id: string };
}

export default function EditTenantPlanPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="entitlements.tenantPlans.edit">
      <TenantPlanEditWizardView planId={id} />
    </ModuleErrorBoundary>
  );
}
