import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const FeatureDefinitionFormView = dynamic(() =>
  import("@modules/entitlements/tenant-plans").then((m) => ({
    default: m.FeatureDefinitionFormView,
  })),
);

export const metadata: Metadata = {
  title: "Feature Definition Details",
  description: "View feature definition configuration, limits, and value types",
};

interface Props {
  params: { id: string };
}

export default function FeatureDefinitionViewPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.view">
      <FeatureDefinitionFormView featureId={id} isViewMode={true} />
    </ModuleErrorBoundary>
  );
}
