import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const DsrView = dynamic(() =>
  import("@modules/compliance/dsr").then((m) => ({ default: m.DsrView })),
);

export const metadata: Metadata = {
  title: "Data Subject Requests",
  description: "Manage Data Subject Requests (DSR) — export, erasure, rectification, restriction",
};

export default function ComplianceDsrPage() {
  return (
    <ModuleErrorBoundary moduleName="compliance.dsrTitle">
      <DsrView />
    </ModuleErrorBoundary>
  );
}
