import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { DepartmentsView } from "@modules/organization-core/departments";

export const Route = createFileRoute("/_modules/organization/departments")({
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
