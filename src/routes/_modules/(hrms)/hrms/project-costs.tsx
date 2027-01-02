import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ProjectCostsView } from "@modules/hrms/project-costs";

export const Route = createFileRoute("/_modules/(hrms)/hrms/project-costs")({
  component: ProjectCostsPage,
  head: () =>
    routeHead({
      title: "Project Labour Cost Allocation | SCRIPE HRMS",
      description: "Reconcile finalized payroll costs across contracting projects",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ProjectCostsPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.projectCosts">
      <ProjectCostsView />
    </ModuleErrorBoundary>
  );
}
