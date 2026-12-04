/**
 * Employee Directory Page
 *
 * Server component rendering the Employee Directory Workspace.
 */
import { Suspense } from "react";
import { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const metadata: Metadata = {
  title: "Employees | SCRIPE HRMS",
  description: "Employee Directory & Workspace",
};

export default function EmployeesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.employees">
      <Suspense fallback={null}>
        <EmployeeDirectoryView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
