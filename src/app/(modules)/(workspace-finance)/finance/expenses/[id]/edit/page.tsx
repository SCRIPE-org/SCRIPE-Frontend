import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpenseFormView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Edit Expense | Finance | SCRIPE",
  description: "Update an editable draft operating expense.",
};

export default async function FinanceEditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpenseFormView expenseId={decodeURIComponent(id)} />
    </ModuleErrorBoundary>
  );
}
