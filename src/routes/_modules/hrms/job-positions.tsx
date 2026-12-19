import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JobPositionsView } from "@modules/hrms/jobs";

export const Route = createFileRoute("/_modules/hrms/job-positions")({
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
