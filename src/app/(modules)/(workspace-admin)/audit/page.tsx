import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const AuditView = dynamic(() =>
  import("@modules/monitoring/audit").then((m) => ({ default: m.AuditView })),
);

export const metadata: Metadata = {
  title: "Audit Log",
  description: "View and search the complete audit trail of all system events",
};

export default function AuditPage() {
  return (
    <ModuleErrorBoundary moduleName="audit.title">
      <AuditView />
    </ModuleErrorBoundary>
  );
}
