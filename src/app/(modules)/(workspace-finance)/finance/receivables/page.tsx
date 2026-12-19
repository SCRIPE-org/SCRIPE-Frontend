import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceReceivablesView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Receivables | Finance | SCRIPE",
  description: "Branch-scoped receivables, consolidated invoices, and manual invoice issuance.",
};

export default function FinanceReceivablesPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.receivables.title">
      <FinanceReceivablesView />
    </ModuleErrorBoundary>
  );
}
