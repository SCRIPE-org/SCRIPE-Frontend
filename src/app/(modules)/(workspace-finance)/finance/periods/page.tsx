import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountingPeriodsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Accounting Periods | Finance | SCRIPE",
  description: "Legal-entity scoped fiscal accounting periods and closing lifecycle.",
};

export default function FinanceAccountingPeriodsPage() {
  return (
    <ModuleErrorBoundary moduleName="financePeriods.title">
      <AccountingPeriodsView />
    </ModuleErrorBoundary>
  );
}
