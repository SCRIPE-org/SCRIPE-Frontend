import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * StaffCompetency Page
 *
 * Server component that imports and renders the StaffCompetency list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { StaffCompetencyListView } from "@modules/hrms/staff-competency/src/presentation/views/StaffCompetencyListView";

export const Route = createFileRoute("/_modules/hrms/staff-competencies")({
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
