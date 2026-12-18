"use client";

import { AlertCircle, Lock, Plus, ReceiptText, RefreshCw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { Input } from "@core/ui/input";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { FinanceInvoiceDetailSheet } from "../components/FinanceInvoiceDetailSheet";
import { FinanceIssueInvoiceDialog } from "../components/FinanceIssueInvoiceDialog";
import { FinanceNav } from "../components/FinanceNav";
import { FinanceReceivablesTable } from "../components/FinanceReceivablesTable";
import { FinanceScopeFilterBar } from "../components/FinanceScopeFilterBar";
import {
  useFinanceReceivablesViewModel,
  type FinanceReceivableStatusFilter,
} from "../viewmodels/useFinanceReceivablesViewModel";

const STATUS_TABS: FinanceReceivableStatusFilter[] = [
  "all",
  "outstanding",
  "partiallyPaid",
  "paid",
];

/**
 * Sovereign `/finance/receivables` view supporting Branch/Site/Department scope filters,
 * manual Finance invoice issuance without Venue, and consolidated cross-branch line inspection
 * with redacted "Other branches (restricted)" summary rows.
 */
export function FinanceReceivablesView() {
  useModuleLocales(() => import("../../../locales"), "finance");
  const { t, direction } = useI18n();
  const model = useFinanceReceivablesViewModel({
    fallbackError: t("finance.common.errorDescription"),
    issueValidation: t("finance.receivables.issueDialog.validation"),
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
    <div className="space-y-6" dir={direction} data-testid="finance-receivables-view">
      <PageHeader
        icon={ReceiptText}
        title={t("finance.receivables.title")}
        description={t("finance.receivables.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => void model.refetch()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>{t("finance.common.refresh")}</span>
            </Button>
            {model.canIssueInvoice && (
              <Button type="button" size="sm" onClick={() => model.setIssueDialogOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                <span>{t("finance.receivables.issueAction")}</span>
              </Button>
            )}
          </div>
        }
      />

      <FinanceNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="h-9 w-56"
            placeholder={t("finance.receivables.searchPlaceholder")}
            value={model.searchQuery}
            onChange={(e) => model.setSearchQuery(e.target.value)}
          />
          {STATUS_TABS.map((tab) => {
            const labelKey =
              tab === "all"
                ? "filterAll"
                : tab === "outstanding"
                  ? "filterOutstanding"
                  : tab === "partiallyPaid"
                    ? "filterPartiallyPaid"
                    : "filterPaid";
            return (
              <Button
                key={tab}
                type="button"
                size="sm"
                variant={model.statusFilter === tab ? "default" : "outline"}
                onClick={() => model.setStatusFilter(tab)}
              >
                {t(`finance.receivables.${labelKey}`)}
              </Button>
            );
          })}
        </div>
      </div>

      {model.error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("finance.common.errorTitle")}</AlertTitle>
          <AlertDescription>{t("finance.common.errorDescription")}</AlertDescription>
        </Alert>
      )}

      {model.loading ? (
        <LoadingRegion loading={true}>
          <TableSkeleton rows={6} columns={5} />
        </LoadingRegion>
      ) : model.invoices.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title={t("finance.receivables.emptyTitle")}
          description={t("finance.receivables.emptyDescription")}
        />
      ) : (
        <FinanceReceivablesTable
          invoices={model.invoices}
          scopeMaps={scopeMaps}
          onInspect={model.setInspectedInvoiceId}
        />
      )}

      {model.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-nx-ink-2">
            {t("finance.common.pageIndicator", {
              page: model.page,
              total: model.totalPages,
            })}
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={model.page <= 1}
              onClick={() => model.setPage((prev) => Math.max(1, prev - 1))}
            >
              {t("finance.common.previous")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={model.page >= model.totalPages}
              onClick={() => model.setPage((prev) => Math.min(model.totalPages, prev + 1))}
            >
              {t("finance.common.next")}
            </Button>
          </div>
        </div>
      )}

      <FinanceInvoiceDetailSheet
        open={Boolean(model.inspectedInvoiceId)}
        onOpenChange={(open) => {
          if (!open) model.setInspectedInvoiceId(null);
        }}
        invoice={model.inspectedInvoice}
        loading={model.detailLoading}
        venueEnabled={model.venueEnabled}
        canRecordPayment={model.canRecordPayment}
        scopeMaps={scopeMaps}
      />

      <FinanceIssueInvoiceDialog model={model} />
    </div>
  );
}
