"use client";

import { Banknote, Lock } from "lucide-react";
import { useSearchParams } from "@core/routing/navigation";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { FinanceNav } from "../components/FinanceNav";
import { FinancePaymentAllocateCard } from "../components/FinancePaymentAllocateCard";
import { FinancePaymentRecentCard } from "../components/FinancePaymentRecentCard";
import { FinancePaymentRecordCard } from "../components/FinancePaymentRecordCard";
import { FinancePaymentRefundCard } from "../components/FinancePaymentRefundCard";
import { FinancePaymentTimelineCard } from "../components/FinancePaymentTimelineCard";
import { FinanceScopeFilterBar } from "../components/FinanceScopeFilterBar";
import { useFinancePaymentsViewModel } from "../viewmodels/useFinancePaymentsViewModel";

/**
 * Sovereign `/finance/payments` view supporting Branch/Site/Department scoped payment
 * capture, explicit line-level allocation & refund attribution (excluding restricted rows),
 * and append-only payment timeline inspection.
 */
export function FinancePaymentsView() {
  useModuleLocales(() => import("../../../locales"), "finance");
  const { t, direction } = useI18n();
  const searchParams = useSearchParams();

  const model = useFinancePaymentsViewModel({
    initialInvoiceId: searchParams.get("invoiceId"),
    initialPaymentId: searchParams.get("paymentId"),
    initialAction: searchParams.get("action") as "record" | "refund" | "allocate" | null,
    messages: {
      fallbackError: t("finance.common.errorDescription"),
      validation: t("finance.payments.validation"),
      allocationPending: (payment) => t("finance.payments.allocationPending", { payment }),
      receiptPending: (payment) => t("finance.payments.receiptPending", { payment }),
    },
  });

  if (!model.canView) {
    return (
      <EmptyState
        icon={Lock}
        title={t("finance.common.permissionTitle")}
        description={t("finance.common.permissionDescription")}
      />
    );
  }

  const scopeMaps = {
    branchNameById: model.scopeOptions.branchNameById,
    siteNameById: model.scopeOptions.siteNameById,
    departmentNameById: model.scopeOptions.departmentNameById,
    labels: {
      branch: t("finance.scope.branch"),
      site: t("finance.scope.site"),
      department: t("finance.scope.department"),
      tenantWide: t("finance.scope.levels.Tenant"),
      levels: {
        Tenant: t("finance.scope.levels.Tenant"),
        Branch: t("finance.scope.levels.Branch"),
        Site: t("finance.scope.levels.Site"),
        Department: t("finance.scope.levels.Department"),
        Consolidated: t("finance.scope.levels.Consolidated"),
      },
    },
  };

  return (
    <div className="space-y-6" dir={direction} data-testid="finance-payments-view">
      <PageHeader
        icon={Banknote}
        title={t("finance.payments.title")}
        description={t("finance.payments.subtitle")}
      />

      <FinanceNav />

      <FinanceScopeFilterBar
        branchId={model.branchFilter}
        siteId={model.siteFilter}
        departmentId={model.departmentFilter}
        onBranchChange={model.setBranchFilter}
        onSiteChange={model.setSiteFilter}
        onDepartmentChange={model.setDepartmentFilter}
        onReset={model.resetScope}
        branches={model.scopeOptions.branches}
        sites={model.scopeOptions.sites}
        departments={model.scopeOptions.departments}
        canViewBranches={model.scopeOptions.canViewBranches}
        canViewSites={model.scopeOptions.canViewSites}
        canViewDepartments={model.scopeOptions.canViewDepartments}
      />

      {model.error && (
        <Alert variant="destructive">
          <AlertTitle>{t("finance.common.errorTitle")}</AlertTitle>
          <AlertDescription>{model.error}</AlertDescription>
        </Alert>
      )}

      {model.notice && (
        <Alert variant="success">
          <AlertDescription>
            {t(
              model.notice === "refunded"
                ? "finance.payments.refundedToast"
                : model.notice === "allocated"
                  ? "finance.payments.allocatedToast"
                  : "finance.payments.savedToast",
            )}
          </AlertDescription>
        </Alert>
      )}

      {model.loading ? (
        <LoadingRegion loading={true}>
          <CardGridSkeleton count={2} className="sm:grid-cols-1 md:grid-cols-1 xl:grid-cols-1" />
        </LoadingRegion>
      ) : (
        <div className="space-y-6">
          <FinancePaymentRecordCard model={model} />
          <FinancePaymentAllocateCard model={model} scopeMaps={scopeMaps} />
          <FinancePaymentRefundCard model={model} scopeMaps={scopeMaps} />
          <FinancePaymentTimelineCard
            timeline={model.timeline}
            loading={model.timelineLoading}
            onClose={model.closeTimeline}
            scopeMaps={scopeMaps}
          />
          <FinancePaymentRecentCard model={model} scopeMaps={scopeMaps} />
        </div>
      )}
    </div>
  );
}
