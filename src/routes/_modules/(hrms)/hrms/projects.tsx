import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ProjectsManagementView } from "@modules/hrms/projects";

export const Route = createFileRoute("/_modules/(hrms)/hrms/projects")({
  component: ProjectsPage,
  head: () =>
    routeHead({
      title: "Projects & Construction Sites | SCRIPE HRMS",
      description: "Manage contracting projects, geofenced sites, and workforce assignments",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ProjectsPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.projects">
      <ProjectsManagementView />
    </ModuleErrorBoundary>
  );
}
