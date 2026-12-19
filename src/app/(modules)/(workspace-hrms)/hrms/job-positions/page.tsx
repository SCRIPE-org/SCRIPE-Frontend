import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobPositionsView } from "@modules/hrms/jobs";

export const metadata: Metadata = {
  title: "Job Positions | SCRIPE HRMS",
  description: "Manage organizational job positions catalog",
};

export default function JobPositionsPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.jobPositions">
      <JobPositionsView />
    </ModuleErrorBoundary>
  );
}
