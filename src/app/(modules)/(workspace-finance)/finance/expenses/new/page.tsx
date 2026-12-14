import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpenseFormView } from "@modules/finance";

export const metadata: Metadata = {
  title: "New Expense | Finance | SCRIPE",
  description: "Create a new operating expense draft with allocation lines and receipt attachment.",
};

export default async function FinanceCreateExpensePage({
  searchParams,
}: {
  searchParams: Promise<{ legalEntityId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpenseFormView initialLegalEntityId={sp.legalEntityId} />
    </ModuleErrorBoundary>
  );
}
