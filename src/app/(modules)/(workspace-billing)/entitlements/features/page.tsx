import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const FeaturesView = dynamic(() =>
  import("@modules/entitlements/features").then((m) => ({ default: m.FeaturesView })),
);

export const metadata: Metadata = {
  title: "Features",
  description: "Manage the feature catalog for edition-based feature gating",
};

export default function FeaturesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.features.title">
      <FeaturesView />
    </ModuleErrorBoundary>
  );
}
