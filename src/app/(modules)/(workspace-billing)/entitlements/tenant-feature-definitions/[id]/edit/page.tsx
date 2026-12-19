import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const FeatureDefinitionFormView = dynamic(() =>
  import("@modules/entitlements/tenant-plans").then((m) => ({
    default: m.FeatureDefinitionFormView,
  })),
);

export const metadata: Metadata = {
  title: "Edit Feature Definition",
  description: "Edit feature definition configuration, value types, and limits",
};

interface Props {
  params: { id: string };
}

export default function EditFeatureDefinitionPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="entitlements.featureDefinitions.edit">
      <FeatureDefinitionFormView featureId={id} />
    </ModuleErrorBoundary>
  );
}
