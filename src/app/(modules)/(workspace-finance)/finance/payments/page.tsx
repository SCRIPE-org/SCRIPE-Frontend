import { Suspense } from "react";
import type { Metadata } from "@core/routing/metadata";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinancePaymentsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Payments | Finance | SCRIPE",
  description:
    "Record payments, allocate or refund at invoice-line granularity, and audit timelines.",
};

export default function FinancePaymentsPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.payments.title">
      <Suspense fallback={<DetailPageSkeleton kpiCount={3} rows={5} showSidePanel={false} />}>
        <FinancePaymentsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
