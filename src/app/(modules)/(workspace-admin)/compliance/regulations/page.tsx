import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const RegulationView = dynamic(() =>
  import("@modules/compliance/regulations").then((m) => ({ default: m.RegulationView })),
);

export const metadata: Metadata = {
  title: "Regulations & Frameworks",
  description: "Manage compliance regulations and control frameworks",
};

export default function RegulationsPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.regulations.title">
      <RegulationView />
    </ModuleErrorBoundary>
  );
}
