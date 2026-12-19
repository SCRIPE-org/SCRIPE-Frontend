import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-hrms)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Employee Directory Page
 *
 * Server component rendering the Employee Directory Workspace.
 */
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const Route = createFileRoute("/_modules/hrms/employees/")({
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
