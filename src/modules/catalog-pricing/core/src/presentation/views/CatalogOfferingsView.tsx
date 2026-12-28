"use client";

import { AlertCircle, Lock, Package, Plus, RefreshCw } from "lucide-react";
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
import { CatalogPricingNav } from "../components/CatalogPricingNav";
import { CreateOfferingDialog } from "../components/CreateOfferingDialog";
import { OfferingDetailSheet } from "../components/OfferingDetailSheet";
import { buildCatalogScopeLabels, formatMoneyAmount } from "../utils/formatCatalogScope";
import { useCatalogOfferingsViewModel } from "../viewmodels/useCatalogOfferingsViewModel";

const ALL_VALUE = "__all__";

/**
 * Sovereign `/catalog-pricing/offerings` view for creating, filtering, inspecting,
 * and publishing standalone or OrganizationCore-scoped commercial Offerings.
 */
export function CatalogOfferingsView() {
  useModuleLocales(() => import("../../../locales"), "catalogPricing");
  const { t, direction } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();

  const model = useCatalogOfferingsViewModel({
    fallbackError: t("catalogPricing.common.errorTitle"),
    validation: t("catalogPricing.offerings.validation"),
    createdSuccess: t("catalogPricing.offerings.createdToast"),
    publishedSuccess: t("catalogPricing.offerings.publishedToast"),
    taxCreatedSuccess: t("catalogPricing.offerings.taxCreatedToast"),
  });

  if (!model.canView) {
    return (
      <EmptyState
        icon={Lock}
        title={t("catalogPricing.offerings.permissionTitle")}
        description={t("catalogPricing.offerings.permissionDescription")}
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
    <div className="space-y-6" dir={direction} data-testid="catalog-offerings-view">
      <PageHeader
        icon={Package}
        title={t("catalogPricing.offerings.title")}
        description={t("catalogPricing.offerings.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => void model.refetch()}>
              <RefreshCw className="size-4" />
              <span>{t("catalogPricing.offerings.refresh")}</span>
            </Button>
            {model.canPublishOffering && (
              <Button onClick={() => model.setCreateDialogOpen(true)}>
                <Plus className="size-4" />
                <span>{t("catalogPricing.offerings.createAction")}</span>
              </Button>
            )}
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
            <SelectTrigger aria-label={t("catalogPricing.offerings.filters.status")}>
              <SelectValue placeholder={t("catalogPricing.offerings.filters.allStatuses")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>
                {t("catalogPricing.offerings.filters.allStatuses")}
              </SelectItem>
              <SelectItem value="Draft">{t("catalogPricing.offerings.statuses.Draft")}</SelectItem>
              <SelectItem value="Published">
                {t("catalogPricing.offerings.statuses.Published")}
              </SelectItem>
              <SelectItem value="Retired">
                {t("catalogPricing.offerings.statuses.Retired")}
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
              <SelectTrigger aria-label={t("catalogPricing.offerings.filters.branch")}>
                <SelectValue placeholder={t("catalogPricing.offerings.filters.allBranches")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_VALUE}>
                  {t("catalogPricing.offerings.filters.allBranches")}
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
      ) : model.error && model.offerings.length === 0 ? (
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
      ) : model.offerings.length === 0 ? (
        <EmptyState
          icon={Package}
          title={t("catalogPricing.offerings.emptyTitle")}
          description={t("catalogPricing.offerings.emptyDescription")}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("catalogPricing.offerings.columns.name")}</TableHead>
                  <TableHead>{t("catalogPricing.offerings.columns.unit")}</TableHead>
                  <TableHead variant="numeric">
                    {t("catalogPricing.offerings.columns.rate")}
                  </TableHead>
                  <TableHead>{t("catalogPricing.offerings.columns.scope")}</TableHead>
                  <TableHead>{t("catalogPricing.offerings.columns.status")}</TableHead>
                  <TableHead>{t("catalogPricing.offerings.columns.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.offerings.map((offering) => {
                  const scopes = buildCatalogScopeLabels(offering, {
                    branchNameById: model.scopeOptions.branchNameById,
                    siteNameById: model.scopeOptions.siteNameById,
                    departmentNameById: model.scopeOptions.departmentNameById,
                    labels: scopeLabels,
                  });
                  return (
                    <TableRow
                      key={offering.id}
                      className="cursor-pointer"
                      onClick={() => model.setSelectedOfferingId(offering.id)}
                    >
                      <TableCell className="font-medium text-nx-ink">{offering.name}</TableCell>
                      <TableCell className="text-nx-ink-2">
                        {t(`catalogPricing.offerings.units.${offering.pricingUnit}`, {
                          defaultValue: offering.pricingUnit,
                        })}
                      </TableCell>
                      <TableCell variant="numeric">
                        {offering.activeUnitPrice !== null
                          ? formatMoneyAmount(
                              offering.activeUnitPrice,
                              offering.activeCurrencyCode ?? offering.defaultCurrencyCode,
                            )
                          : offering.defaultCurrencyCode}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {scopes.map((label) => (
                            <Badge key={label} variant="outline" className="text-xs">
                              {label}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={offering.status === "Published" ? "active" : "secondary"}>
                          {t(`catalogPricing.offerings.statuses.${offering.status}`, {
                            defaultValue: offering.status,
                          })}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        {model.canPublishOffering && offering.status === "Draft" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={model.isPublishing}
                            onClick={() => {
                              void model.publishOffering(offering.id).then((res) => {
                                if (res.ok) {
                                  toastSuccess(t("catalogPricing.offerings.publishedToast"));
                                } else if (res.error) {
                                  toastError(res.error);
                                }
                              });
                            }}
                          >
                            {t("catalogPricing.offerings.publishAction")}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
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

      <CreateOfferingDialog model={model} onSuccessToast={toastSuccess} />
      <OfferingDetailSheet
        open={Boolean(model.selectedOfferingId)}
        loading={model.detailLoading}
        offering={model.selectedOffering}
        onClose={() => model.setSelectedOfferingId(null)}
      />
    </div>
  );
}
