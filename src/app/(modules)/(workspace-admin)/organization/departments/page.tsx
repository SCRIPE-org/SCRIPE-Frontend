import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { DepartmentsView } from "@modules/organization-core/departments";

export const metadata: Metadata = {
  title: "Departments | Organization",
  description: "Manage organizational departments, branch allocations, and reporting hierarchies",
};

export default function DepartmentsPage() {
  return (
    <ModuleErrorBoundary moduleName="departments.title">
      <DepartmentsView />
    </ModuleErrorBoundary>
  );
}
