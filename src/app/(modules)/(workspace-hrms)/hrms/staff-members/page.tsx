/**
 * StaffMember Page (Backward Compatibility Route)
 *
 * Server component rendering the Employee Directory Workspace at the legacy /hrms/staff-members URL.
 */
import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { EmployeeDirectoryView } from "@modules/hrms/staff-member/src/presentation/views/EmployeeDirectoryView";

export const metadata: Metadata = {
  title: "Staff Members | SCRIPE HRMS",
  description: "Manage Staff Members & Employees",
};

export default function StaffMembersPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.staffMember">
      <EmployeeDirectoryView />
    </ModuleErrorBoundary>
  );
}
