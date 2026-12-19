import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { LeaveManagementView } from "@modules/hrms/leaves";

export const metadata: Metadata = {
  title: "Leaves & Holidays | SCRIPE HRMS",
  description:
    "Annual leave balances, statutory entitlements, leave categories, and public holidays",
};

export default function LeavesPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.leaves">
      <LeaveManagementView />
    </ModuleErrorBoundary>
  );
}
