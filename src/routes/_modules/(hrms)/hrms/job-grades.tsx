import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobGradesView } from "@modules/hrms/jobs";

export const Route = createFileRoute("/_modules/(hrms)/hrms/job-grades")({
  component: JobGradesPage,
  head: () =>
    routeHead({
      title: "Job Grades | SCRIPE HRMS",
      description: "Manage organizational job grades and levels catalog",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function JobGradesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.jobGrades">
      <JobGradesView />
    </ModuleErrorBoundary>
  );
}
