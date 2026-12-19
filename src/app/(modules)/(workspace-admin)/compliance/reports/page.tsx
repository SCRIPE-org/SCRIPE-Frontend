import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const ReportsView = dynamic(() =>
  import("@modules/compliance/reports").then((m) => ({ default: m.ReportsView })),
);

export const metadata: Metadata = {
  title: "Compliance Reports",
  description:
    "Generate and download compliance reports — GDPR, CCPA, DSR summaries, consent audits, and retention analysis",
};

export default function ComplianceReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.reportsTitle">
      <ReportsView />
    </ModuleErrorBoundary>
  );
}
