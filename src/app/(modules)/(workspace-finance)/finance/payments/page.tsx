import { Suspense } from "react";
import type { Metadata } from "next";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { FinancePaymentsView } from "@modules/finance";

export const metadata: Metadata = {
  title: "Payments | Finance | SCRIPE",
  description: "Record payments, allocate or refund at invoice-line granularity, and audit timelines.",
};

export default function FinancePaymentsPage() {
  return (
    <ModuleErrorBoundary moduleName="finance.payments.title">
      <Suspense fallback={<LoadingSpinner showText={false} />}>
        <FinancePaymentsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
