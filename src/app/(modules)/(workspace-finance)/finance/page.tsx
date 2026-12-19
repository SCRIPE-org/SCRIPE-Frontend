import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinanceOverviewView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Finance | SCRIPE",
  description: "Sovereign commercial receivables, payments, and branch-scoped financial telemetry.",
};

export default function FinanceOverviewPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.overview.title">
      <FinanceOverviewView />
    </ModuleErrorBoundary>
  );
}
