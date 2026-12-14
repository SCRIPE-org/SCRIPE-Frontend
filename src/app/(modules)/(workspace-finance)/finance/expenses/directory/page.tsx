import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpensesDirectoryView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Expenses Directory | Finance | SCRIPE",
  description: "Search, filter, sort, and manage company operating expenses.",
};

export default async function FinanceExpensesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ legalEntityId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpensesDirectoryView initialLegalEntityId={sp.legalEntityId} />
    </ModuleErrorBoundary>
  );
}
