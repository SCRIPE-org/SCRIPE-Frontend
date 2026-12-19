import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeProfileView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeProfileView";

export const metadata: Metadata = {
  title: "Employee Profile | SCRIPE HRMS",
  description: "View and edit employee profile, organization placement, and reporting line",
};

interface EmployeeProfilePageProps {
  params: { id: string };
}

export default function EmployeeProfilePage({ params }: EmployeeProfilePageProps) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="hrms.employeeProfile">
      <EmployeeProfileView id={id} />
    </ModuleErrorBoundary>
  );
}
