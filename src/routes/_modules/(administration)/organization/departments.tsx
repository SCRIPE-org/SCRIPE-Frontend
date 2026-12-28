import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/pending/DirectoryPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { DepartmentsView } from "@modules/organization-core/departments";

export const Route = createFileRoute("/_modules/(administration)/organization/departments")({
  component: DepartmentsPage,
  head: () =>
    routeHead({
      title: "Departments | Organization",
      description:
        "Manage organizational departments, branch allocations, and reporting hierarchies",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function DepartmentsPage() {
  return (
    <ModuleErrorBoundary moduleName="departments.title">
      <DepartmentsView />
    </ModuleErrorBoundary>
  );
}
