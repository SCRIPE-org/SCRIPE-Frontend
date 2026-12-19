import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const RetentionView = dynamic(() =>
  import("@modules/compliance/retention").then((m) => ({ default: m.RetentionView })),
);

export const metadata: Metadata = {
  title: "Retention Policies",
  description:
    "Manage data retention policies — configure retention periods, expiry actions, and scheduled execution",
};

export default function ComplianceRetentionPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.retentionTitle">
      <RetentionView />
    </ModuleErrorBoundary>
  );
}
