import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const FinancialsView = dynamic(() =>
  import("@modules/marketplace").then((m) => ({ default: m.FinancialsView })),
);

export const metadata: Metadata = {
  title: "Financials | Marketplace",
  description: "Track app purchases and process developer payouts.",
};

export default function MarketplaceFinancialsPage() {
  return (
    <ModuleErrorBoundary moduleName="marketplace.financialsTitle">
      <FinancialsView />
    </ModuleErrorBoundary>
  );
}
