import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpenseCategoriesView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Expense Categories | Finance | SCRIPE",
  description: "Manage operating expense categories and default chart-of-account mappings.",
};

export default async function FinanceExpenseCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ legalEntityId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpenseCategoriesView initialLegalEntityId={sp.legalEntityId} />
    </ModuleErrorBoundary>
  );
}
