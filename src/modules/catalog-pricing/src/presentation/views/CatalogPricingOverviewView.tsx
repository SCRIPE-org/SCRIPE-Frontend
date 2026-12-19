"use client";

import Link from "@core/routing/link";
import { AlertCircle, Calculator, Lock, Package, Percent, RefreshCw, Tag } from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton, KpiRowSkeleton } from "@core/ui/skeleton-composites";
import { PageHeader } from "@core/ui/page-header";
import { StatGrid } from "@core/ui/stat-card";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { CatalogPricingNav } from "../components/CatalogPricingNav";
import { useCatalogPricingOverviewViewModel } from "../viewmodels/useCatalogPricingOverviewViewModel";
import { buildCatalogScopeLabels, formatMoneyAmount } from "../utils/formatCatalogScope";

/**
 * Sovereign `/catalog-pricing` workspace landing page.
 * Works cleanly with or without Venue enabled.
 */
export function CatalogPricingOverviewView() {
  useModuleLocales(() => import("../../../locales"), "catalogPricing");
  const { t, direction } = useI18n();
  const model = useCatalogPricingOverviewViewModel();

  if (!model.canViewCommercials && !model.canCalculateQuotes) {
    return (
      <EmptyState
        icon={Lock}
        title={t("catalogPricing.offerings.permissionTitle")}
        description={t("catalogPricing.offerings.permissionDescription")}
      />
    );
  }

  if (model.loading) {
    return (
      <LoadingRegion loading={true}>
        <div className="space-y-6">
          <KpiRowSkeleton count={4} />
          <CardGridSkeleton count={3} />
        </div>
      </LoadingRegion>
    );
  }

  if (model.error && model.offerings.length === 0 && model.quotes.length === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title={t("catalogPricing.common.errorTitle")}
        description={
          model.error instanceof Error ? model.error.message : t("catalogPricing.common.errorTitle")
        }
        action={
          <Button variant="outline" onClick={() => void model.refetchAll()}>
            <RefreshCw className="size-4" />
            {t("catalogPricing.common.retry")}
          </Button>
        }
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
    <div className="space-y-6" dir={direction} data-testid="catalog-pricing-overview">
      <PageHeader
        icon={Tag}
        title={t("catalogPricing.overview.title")}
        description={t("catalogPricing.overview.subtitle")}
        badges={
          <Badge variant={model.venueEnabled ? "active" : "secondary"}>
            {t(
              model.venueEnabled
                ? "catalogPricing.overview.venueModeEnabled"
                : "catalogPricing.overview.standaloneModeBadge",
            )}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {model.canViewCommercials && (
              <Button variant="outline" asChild>
                <Link href="/catalog-pricing/offerings">
                  {t("catalogPricing.overview.openOfferings")}
                </Link>
              </Button>
            )}
            {model.canCalculateQuotes && (
              <Button asChild>
                <Link href="/catalog-pricing/quotes">
                  {t("catalogPricing.overview.openQuotes")}
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <CatalogPricingNav />

      <StatGrid
        columns={3}
        items={[
          {
            id: "offerings",
            label: t("catalogPricing.overview.publishedOfferings"),
            value:
              model.canViewCommercials && model.totalOfferingsCount !== null
                ? model.totalOfferingsCount
                : "—",
            icon: Package,
            tone: "info",
            href: model.canViewCommercials ? "/catalog-pricing/offerings" : undefined,
          },
          {
            id: "quotes",
            label: t("catalogPricing.overview.activeQuotes"),
            value:
              model.canCalculateQuotes &&
              !model.activeQuotesError &&
              model.activeQuotesCount !== null
                ? model.activeQuotesCount
                : "—",
            subtitle: model.activeQuotesError
              ? `${t("catalogPricing.common.errorTitle")} — ${t("catalogPricing.common.retry")}`
              : undefined,
            icon: model.activeQuotesError ? AlertCircle : Calculator,
            tone: model.activeQuotesError ? "warning" : "success",
            isLoading: model.activeQuotesLoading,
            onClick: model.activeQuotesError ? () => void model.refetchActiveQuotes() : undefined,
            href:
              model.canCalculateQuotes && !model.activeQuotesError
                ? "/catalog-pricing/quotes"
                : undefined,
          },
          {
            id: "taxes",
            label: t("catalogPricing.overview.taxCategories"),
            value: model.canViewCommercials ? model.taxCategories.length : "—",
            icon: Percent,
            tone: "neutral",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {model.canViewCommercials && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>{t("catalogPricing.overview.recentOfferings")}</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/catalog-pricing/offerings">
                  {t("catalogPricing.overview.openOfferings")}
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {model.offerings.length === 0 ? (
                <p className="text-sm text-nx-ink-2">
                  {t("catalogPricing.overview.emptyOfferings")}
                </p>
              ) : (
                model.offerings.map((offering) => {
                  const scopes = buildCatalogScopeLabels(offering, {
                    branchNameById: model.scopeOptions.branchNameById,
                    siteNameById: model.scopeOptions.siteNameById,
                    departmentNameById: model.scopeOptions.departmentNameById,
                    labels: scopeLabels,
                  });
                  return (
                    <div
                      key={offering.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-nx-line bg-nx-raised p-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="truncate font-medium text-nx-ink">{offering.name}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {scopes.map((label) => (
                            <Badge key={label} variant="outline" className="text-xs">
                              {label}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className="text-sm font-semibold text-nx-ink" dir="ltr">
                          {offering.activeUnitPrice !== null
                            ? formatMoneyAmount(
                                offering.activeUnitPrice,
                                offering.activeCurrencyCode ?? offering.defaultCurrencyCode,
                              )
                            : offering.defaultCurrencyCode}
                        </p>
                        <Badge
                          variant={offering.status === "Published" ? "active" : "secondary"}
                          className="mt-1"
                        >
                          {t(`catalogPricing.offerings.statuses.${offering.status}`, {
                            defaultValue: offering.status,
                          })}
                        </Badge>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        )}

        {model.canCalculateQuotes && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>{t("catalogPricing.overview.recentQuotes")}</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/catalog-pricing/quotes">
                  {t("catalogPricing.overview.openQuotes")}
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {model.quotes.length === 0 ? (
                <p className="text-sm text-nx-ink-2">{t("catalogPricing.overview.emptyQuotes")}</p>
              ) : (
                model.quotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-nx-line bg-nx-raised p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-mono text-sm font-semibold text-nx-ink" dir="ltr">
                        {quote.quoteNumber}
                      </p>
                      <p className="truncate text-xs text-nx-ink-2">
                        {buildCatalogScopeLabels(quote, {
                          branchNameById: model.scopeOptions.branchNameById,
                          siteNameById: model.scopeOptions.siteNameById,
                          departmentNameById: model.scopeOptions.departmentNameById,
                          labels: scopeLabels,
                        }).join(" · ")}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="text-sm font-semibold text-nx-ink" dir="ltr">
                        {formatMoneyAmount(quote.grandTotal, quote.currencyCode)}
                      </p>
                      <Badge
                        variant={quote.status === "Active" ? "active" : "secondary"}
                        className="mt-1"
                      >
                        {t(`catalogPricing.quotes.statuses.${quote.status}`, {
                          defaultValue: quote.status,
                        })}
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
