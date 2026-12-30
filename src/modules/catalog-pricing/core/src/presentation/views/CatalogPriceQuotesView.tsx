"use client";

import { AlertCircle, Calculator, Eye, Lock, Plus, RefreshCw } from "lucide-react";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { CalculateQuoteDialog } from "../components/CalculateQuoteDialog";
import { CatalogPricingNav } from "../components/CatalogPricingNav";
import { OverrideQuoteDialog } from "../components/OverrideQuoteDialog";
import { QuoteDetailSheet } from "../components/QuoteDetailSheet";
import { buildCatalogScopeLabels, formatMoneyAmount } from "../utils/formatCatalogScope";
import { useCatalogPriceQuotesViewModel } from "../viewmodels/useCatalogPriceQuotesViewModel";

const ALL_VALUE = "__all__";

/**
 * Sovereign `/catalog-pricing/quotes` view for listing, calculating, inspecting,
 * and overriding commercial Price Quotes across non-Venue Offerings and org scopes.
 */
export function CatalogPriceQuotesView() {
  useModuleLocales(() => import("../../../locales"), "catalogPricing");
  const { t, direction } = useI18n();
  const { success: toastSuccess } = useEnhancedToast();

  const model = useCatalogPriceQuotesViewModel({
    fallbackError: t("catalogPricing.common.errorTitle"),
    validation: t("catalogPricing.quotes.validation"),
    overrideValidation: t("catalogPricing.quotes.overrideValidation"),
  });

  if (!model.canCalculateQuote) {
    return (
      <EmptyState
        icon={Lock}
        title={t("catalogPricing.quotes.permissionTitle")}
        description={t("catalogPricing.quotes.permissionDescription")}
      />
    );
  }

  const scopeLabels = {
    branch: t("catalogPricing.offerings.scopeLabels.branch"),
    site: t("catalogPricing.offerings.scopeLabels.site"),
    department: t("catalogPricing.offerings.scopeLabels.department"),
    venueResource: t("catalogPricing.offerings.scopeLabels.venueResource"),
    tenantWide: t("catalogPricing.offerings.scopeLabels.tenantWide"),
  };

  return (
    <div className="space-y-6" dir={direction} data-testid="catalog-price-quotes-view">
      <PageHeader
        icon={Calculator}
        title={t("catalogPricing.quotes.title")}
        description={t("catalogPricing.quotes.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => void model.refetch()}>
              <RefreshCw className="size-4" />
              <span>{t("catalogPricing.quotes.refresh")}</span>
            </Button>
            <Button onClick={() => model.setCalculateDialogOpen(true)}>
              <Plus className="size-4" />
              <span>{t("catalogPricing.quotes.calculateAction")}</span>
            </Button>
          </div>
        }
      />

      <CatalogPricingNav />

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-48">
          <Select
            value={model.statusFilter || ALL_VALUE}
            onValueChange={(val) => model.setStatusFilter(val === ALL_VALUE ? "" : val)}
          >
            <SelectTrigger aria-label={t("catalogPricing.quotes.filters.status")}>
              <SelectValue placeholder={t("catalogPricing.quotes.filters.allStatuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>
                {t("catalogPricing.quotes.filters.allStatuses")}
              </SelectItem>
              <SelectItem value="Active">{t("catalogPricing.quotes.statuses.Active")}</SelectItem>
              <SelectItem value="Expired">{t("catalogPricing.quotes.statuses.Expired")}</SelectItem>
              <SelectItem value="Converted">
                {t("catalogPricing.quotes.statuses.Converted")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {model.scopeOptions.canViewBranches && (
          <div className="w-60">
            <Select
              value={model.branchFilter || ALL_VALUE}
              onValueChange={(val) => model.setBranchFilter(val === ALL_VALUE ? "" : val)}
            >
              <SelectTrigger aria-label={t("catalogPricing.quotes.filters.branch")}>
                <SelectValue placeholder={t("catalogPricing.quotes.filters.allBranches")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("catalogPricing.quotes.filters.allBranches")}
                </SelectItem>
                {model.scopeOptions.branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {model.loading ? (
        <LoadingRegion loading={true}>
          <TableSkeleton rows={6} columns={5} />
        </LoadingRegion>
      ) : model.error && model.quotes.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title={t("catalogPricing.common.errorTitle")}
          description={
            model.error instanceof Error
              ? model.error.message
              : t("catalogPricing.common.errorTitle")
          }
          action={
            <Button variant="outline" onClick={() => void model.refetch()}>
              <RefreshCw className="size-4" />
              <span>{t("catalogPricing.common.retry")}</span>
            </Button>
          }
        />
      ) : model.quotes.length === 0 ? (
        <EmptyState
          icon={Calculator}
          title={t("catalogPricing.quotes.emptyTitle")}
          description={t("catalogPricing.quotes.emptyDescription")}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("catalogPricing.quotes.columns.quoteNumber")}</TableHead>
                  <TableHead>{t("catalogPricing.quotes.columns.offering")}</TableHead>
                  <TableHead>{t("catalogPricing.offerings.columns.scope")}</TableHead>
                  <TableHead variant="numeric">
                    {t("catalogPricing.quotes.columns.grandTotal")}
                  </TableHead>
                  <TableHead>{t("catalogPricing.quotes.columns.status")}</TableHead>
                  <TableHead>{t("catalogPricing.quotes.columns.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.quotes.map((quote) => (
                  <TableRow
                    key={quote.id}
                    className="cursor-pointer"
                    onClick={() => model.setInspectedQuoteId(quote.id)}
                  >
                    <TableCell className="font-mono font-medium text-nx-ink" dir="ltr">
                      {quote.quoteNumber}
                    </TableCell>
                    <TableCell className="text-nx-ink-2">
                      {model.offeringNameById.get(quote.offeringId) ?? quote.offeringId.slice(0, 8)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {buildCatalogScopeLabels(quote, {
                          branchNameById: model.scopeOptions.branchNameById,
                          siteNameById: model.scopeOptions.siteNameById,
                          departmentNameById: model.scopeOptions.departmentNameById,
                          labels: scopeLabels,
                        }).map((label) => (
                          <Badge key={label} variant="outline" className="text-xs">
                            {label}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell variant="numeric" className="font-semibold text-nx-ink">
                      {formatMoneyAmount(quote.grandTotal, quote.currencyCode)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={quote.status === "Active" ? "active" : "secondary"}>
                        {t(`catalogPricing.quotes.statuses.${quote.status}`, {
                          defaultValue: quote.status,
                        })}
                      </Badge>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => model.setInspectedQuoteId(quote.id)}
                        >
                          <Eye className="size-4" />
                          <span>{t("catalogPricing.quotes.detail.inspectAction")}</span>
                        </Button>
                        {model.canOverridePrice && quote.status === "Active" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => model.setOverrideTargetQuote(quote)}
                          >
                            {t("catalogPricing.quotes.overrideAction")}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {model.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-nx-ink-2">
          <span>
            {t("catalogPricing.common.pageSummary", {
              page: model.page,
              totalPages: model.totalPages,
              totalCount: model.totalCount,
            })}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={model.page <= 1}
              onClick={() => model.setPage(Math.max(1, model.page - 1))}
            >
              {t("catalogPricing.common.previousPage")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={model.page >= model.totalPages}
              onClick={() => model.setPage(model.page + 1)}
            >
              {t("catalogPricing.common.nextPage")}
            </Button>
          </div>
        </div>
      )}

      <CalculateQuoteDialog model={model} onSuccessToast={toastSuccess} />
      <OverrideQuoteDialog model={model} onSuccessToast={toastSuccess} />
      <QuoteDetailSheet
        open={Boolean(model.inspectedQuoteId)}
        loading={model.detailLoading}
        quote={model.inspectedQuote}
        canOverride={model.canOverridePrice}
        onOverride={(quote) => model.setOverrideTargetQuote(quote)}
        onClose={() => model.setInspectedQuoteId(null)}
      />
    </div>
  );
}
