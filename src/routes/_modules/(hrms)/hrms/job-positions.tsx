import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobPositionsView } from "@modules/hrms/jobs";

export const Route = createFileRoute("/_modules/(hrms)/hrms/job-positions")({
  component: JobPositionsPage,
  head: () =>
    routeHead({
      title: "Job Positions | SCRIPE HRMS",
      description: "Manage organizational job positions catalog",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function JobPositionsPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.jobPositions">
      <JobPositionsView />
    </ModuleErrorBoundary>
  );
}
