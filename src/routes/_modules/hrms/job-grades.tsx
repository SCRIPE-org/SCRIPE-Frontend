import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobGradesView } from "@modules/hrms/jobs";

export const Route = createFileRoute("/_modules/hrms/job-grades")({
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
