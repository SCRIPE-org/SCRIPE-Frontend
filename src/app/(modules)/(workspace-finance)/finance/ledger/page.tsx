import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { GeneralLedgerView } from "@modules/finance";

export const metadata: Metadata = {
  title: "General Ledger | Finance | SCRIPE",
  description: "Account general ledger movements and balances derived from posted journal entries.",
};

export default function FinanceGeneralLedgerPage() {
  return (
    <ModuleErrorBoundary moduleName="financeLedger.title">
      <GeneralLedgerView />
    </ModuleErrorBoundary>
  );
}
