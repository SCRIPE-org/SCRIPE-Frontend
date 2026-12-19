import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const InvoiceListView = dynamic(() =>
  import("@modules/entitlements/billing").then((m) => ({ default: m.InvoiceListView })),
);

export const metadata: Metadata = {
  title: "Invoices",
  description: "View and manage billing invoices",
};

export default function InvoicesPage() {
  return (
    <ModuleErrorBoundary moduleName="billing.invoices">
      <InvoiceListView />
    </ModuleErrorBoundary>
  );
}
