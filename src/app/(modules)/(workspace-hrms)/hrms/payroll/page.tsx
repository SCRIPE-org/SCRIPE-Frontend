import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { PayrollManagementView } from "@modules/hrms/payroll";

export const metadata: Metadata = {
  title: "Payroll Management | SCRIPE HRMS",
  description: "Payroll periods, draft calculation runs, and employee gross earnings breakdowns",
};

export default function PayrollPage() {
  return (
    <ModuleErrorBoundary moduleName="hrms.payroll">
      <PayrollManagementView />
    </ModuleErrorBoundary>
  );
}
