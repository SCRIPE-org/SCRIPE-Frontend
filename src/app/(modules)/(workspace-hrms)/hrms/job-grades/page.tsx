import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobGradesView } from "@modules/hrms/jobs";

export const metadata: Metadata = {
  title: "Job Grades | SCRIPE HRMS",
  description: "Manage organizational job grades and levels catalog",
};

export default function JobGradesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.jobGrades">
      <JobGradesView />
    </ModuleErrorBoundary>
  );
}
