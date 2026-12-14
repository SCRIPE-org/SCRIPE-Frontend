import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ExpensesOverviewView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Expenses Overview | Finance | SCRIPE",
  description: "Company operating expenses KPIs, status posture, and category breakdown.",
};

export default async function FinanceExpensesOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ legalEntityId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <ModuleErrorBoundary moduleName="financeExpenses.workspaceTitle">
      <ExpensesOverviewView initialLegalEntityId={sp.legalEntityId} />
    </ModuleErrorBoundary>
  );
}
