import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * StaffCompetency Page
 *
 * TanStack route that imports and renders the StaffCompetency list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffCompetencyListView } from "@modules/hrms/staff-competency/src/presentation/views/StaffCompetencyListView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/staff-competencies")({
  component: StaffCompetenciesPage,
  head: () =>
    routeHead({
      title: "Staff Competencies",
      description: "Manage Staff Competencies",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function StaffCompetenciesPage() {
  return (
    <ModuleErrorBoundary moduleName="staffCompetency.title">
      <StaffCompetencyListView />
    </ModuleErrorBoundary>
  );
}
