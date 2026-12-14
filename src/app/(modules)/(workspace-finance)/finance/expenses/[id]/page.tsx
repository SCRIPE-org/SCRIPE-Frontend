import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpenseDetailsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Expense Details | Finance | SCRIPE",
  description: "Inspect operating expense details, receipts, approvals, and ledger postings.",
};

export default async function FinanceExpenseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpenseDetailsView expenseId={decodeURIComponent(id)} />
    </ModuleErrorBoundary>
  );
}
