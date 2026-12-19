import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const OverridesView = dynamic(() =>
  import("@modules/entitlements/overrides").then((m) => ({ default: m.OverridesView })),
);

export const metadata: Metadata = {
  title: "Feature Overrides",
  description: "Manage per-tenant feature value overrides",
};

interface Props {
  params: { tenantId: string };
}

export default function OverridesPage({ params }: Props) {
  const { tenantId } = params;

  return (
    <ModuleErrorBoundary moduleName="entOverrides.overrides.title">
      <OverridesView tenantId={tenantId} />
    </ModuleErrorBoundary>
  );
}
