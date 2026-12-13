import type { Metadata } from "next";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { AccountingAccountsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Chart of Accounts | Finance | SCRIPE",
  description: "Legal-entity scoped chart of accounts, hierarchy, and posting controls.",
};

export default function FinanceAccountsPage() {
  return (
    <ModuleErrorBoundary moduleName="financeAccounts.title">
      <AccountingAccountsView />
    </ModuleErrorBoundary>
  );
}
