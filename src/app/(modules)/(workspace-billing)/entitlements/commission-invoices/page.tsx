import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const CommissionInvoicesView = dynamic(() =>
  import("@modules/entitlements/commission-ledger").then((m) => ({
    default: m.CommissionInvoicesView,
  })),
);

export const metadata: Metadata = {
  title: "Commission Invoices",
  description: "View your commission invoices charged by the platform.",
};

export default function CommissionInvoicesPage() {
  return (
    <ModuleErrorBoundary moduleName="entitlements.commissionLedger.invoicesTitle">
      <CommissionInvoicesView />
    </ModuleErrorBoundary>
  );
}
