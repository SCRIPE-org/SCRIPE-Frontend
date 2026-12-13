import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { JournalEntriesView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Journal Entries | Finance | SCRIPE",
  description: "Double-entry accounting journals and balanced multi-line entries.",
};

export default function FinanceJournalEntriesPage() {
  return (
    <ModuleErrorBoundary moduleName="financeJournals.title">
      <JournalEntriesView />
    </ModuleErrorBoundary>
  );
}
