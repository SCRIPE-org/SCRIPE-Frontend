import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { TrialBalanceView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Trial Balance | Finance | SCRIPE",
  description: "Six-column reconciled trial balance derived from posted journal entries.",
};

export default function FinanceTrialBalancePage() {
  return (
    <ModuleErrorBoundary moduleName="financeTrialBalance.title">
      <TrialBalanceView />
    </ModuleErrorBoundary>
  );
}
