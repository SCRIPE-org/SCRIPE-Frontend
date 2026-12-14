import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpenseReportsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Expense Reports | Finance | SCRIPE",
  description: "Operating expense breakdowns by category, organization unit, and settlement status.",
};

export default async function FinanceExpenseReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ legalEntityId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpenseReportsView initialLegalEntityId={sp.legalEntityId} />
    </ModuleErrorBoundary>
  );
}
