import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-hrms/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * Employee Directory Page
 *
 * TanStack route rendering the Employee Directory Workspace.
 */
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const Route = createFileRoute("/_modules/(hrms)/hrms/employees/")({
  component: EmployeesPage,
  head: () =>
    routeHead({
      title: "Employees | SCRIPE HRMS",
      description: "Employee Directory & Workspace",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EmployeesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.employees">
      <Suspense fallback={null}>
        <EmployeeDirectoryView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
