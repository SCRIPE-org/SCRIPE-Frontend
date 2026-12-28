"use client";

import Link from "@core/routing/link";
import {
  AlertCircle,
  Banknote,
  CircleDollarSign,
  Lock,
  ReceiptText,
  RefreshCw,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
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
import { FinanceNav } from "../components/FinanceNav";
import { FinanceScopeFilterBar } from "../components/FinanceScopeFilterBar";
import { formatFinanceAmount, formatFinanceMoney } from "../utils/formatFinance";
import {
  useFinanceOverviewViewModel,
  type FinanceOverviewRange,
} from "../viewmodels/useFinanceOverviewViewModel";

const RANGES: FinanceOverviewRange[] = ["today", "days7", "days30", "thisMonth"];

/**
 * Sovereign `/finance` Overview dashboard.
 * Operates cleanly standalone without Venue (`Venue.Enabled === false`), surfacing Venue
 * resource breakdown cards only when Venue is enabled.
 */
export function FinanceOverviewView() {
  useModuleLocales(() => import("../../../locales"), "finance");
  const { t, language, direction } = useI18n();
  const model = useFinanceOverviewViewModel();

  if (!model.canViewReceivables && !model.canViewPayments) {
    return (
      <EmptyState
        icon={Lock}
        title={t("finance.common.permissionTitle")}
        description={t("finance.common.permissionDescription")}
      />
    );
  }

  const currency = model.summary?.currencyCode || "USD";
  const summary = model.summary;

  return (
    <div className="space-y-6" dir={direction} data-testid="finance-overview-view">
      <PageHeader
        icon={WalletCards}
        title={t("finance.overview.title")}
        description={t("finance.overview.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={model.loading}
              onClick={() => void model.refresh()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>{t("finance.common.refresh")}</span>
            </Button>
            {model.canViewReceivables && (
              <Button variant="outline" size="sm" asChild>
                <Link href="/finance/receivables">
                  <ReceiptText className="size-4" aria-hidden="true" />
                  <span>{t("finance.overview.viewReceivables")}</span>
                </Link>
              </Button>
            )}
            {model.canViewPayments && (
              <Button size="sm" asChild>
                <Link href="/finance/payments">
                  <Banknote className="size-4" aria-hidden="true" />
                  <span>{t("finance.overview.viewPayments")}</span>
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <FinanceNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FinanceScopeFilterBar
          branchId={model.branchId}
          siteId={model.siteId}
          departmentId={model.departmentId}
          onBranchChange={model.setBranchId}
          onSiteChange={model.setSiteId}
          onDepartmentChange={model.setDepartmentId}
          onReset={model.resetScope}
          branches={model.scopeOptions.branches}
          sites={model.scopeOptions.sites}
          departments={model.scopeOptions.departments}
          canViewBranches={model.scopeOptions.canViewBranches}
          canViewSites={model.scopeOptions.canViewSites}
          canViewDepartments={model.scopeOptions.canViewDepartments}
        />

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-nx-line bg-nx-surface p-1">
          {RANGES.map((range) => (
            <Button
              key={range}
              type="button"
              size="sm"
              variant={model.dateRange === range ? "default" : "ghost"}
              onClick={() => model.setDateRange(range)}
            >
              {t(`finance.overview.filters.${range}`)}
            </Button>
          ))}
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
          <div className="space-y-6">
            <KpiRowSkeleton count={4} />
            <CardGridSkeleton count={2} className="sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-2" />
          </div>
        </LoadingRegion>
      ) : (
        <>
          {summary && (
            <StatGrid
              columns={2}
              className="2xl:grid-cols-4"
              items={[
                {
                  label: t("finance.overview.kpis.commercialValue"),
                  value: formatFinanceAmount(summary.commercialValue, language),
                  suffix: currency,
                  icon: CircleDollarSign,
                },
                {
                  label: t("finance.overview.kpis.collected"),
                  value: formatFinanceAmount(summary.collected, language),
                  suffix: currency,
                  icon: Banknote,
                  tone: "success",
                },
                {
                  label: t("finance.overview.kpis.outstanding"),
                  value: formatFinanceAmount(summary.outstanding, language),
                  suffix: currency,
                  icon: ReceiptText,
                  tone: summary.outstanding > 0 ? "warning" : "neutral",
                },
                {
                  label: t("finance.overview.kpis.netCollected"),
                  value: formatFinanceAmount(summary.netCollected, language),
                  suffix: currency,
                  icon: TrendingUp,
                  subtitle: `${t("finance.overview.kpis.refunds")}: ${formatFinanceMoney(
                    summary.refunds,
                    currency,
                    language,
                  )}`,
                },
              ]}
            />
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("finance.overview.trendTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {model.trendBuckets.length === 0 ? (
                  <p className="text-sm text-nx-ink-2">{t("finance.overview.noData")}</p>
                ) : (
                  model.trendBuckets.slice(-6).map((bucket) => (
                    <div
                      key={bucket.timestampUtc}
                      className="flex items-center justify-between rounded-md border border-nx-line bg-nx-raised px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-nx-ink">{bucket.bucketLabel}</span>
                      <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                        {formatFinanceMoney(bucket.netCollected, bucket.currencyCode, language)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("finance.overview.paymentMethodsTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {model.paymentMethods.length === 0 ? (
                  <p className="text-sm text-nx-ink-2">{t("finance.overview.noData")}</p>
                ) : (
                  model.paymentMethods.map((item) => (
                    <div
                      key={`${item.method}-${item.currencyCode}`}
                      className="flex items-center justify-between rounded-md border border-nx-line bg-nx-raised px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-nx-ink">
                          {t(`finance.payments.methods.${item.method}`, {
                            defaultValue: item.method,
                          })}
                        </span>
                        <Badge variant="outline">
                          {t("finance.overview.transactionsCount", { count: item.count })}
                        </Badge>
                      </div>
                      <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                        {formatFinanceMoney(item.amount, item.currencyCode, language)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {model.venueEnabled && model.resourcePerformance.length > 0 && (
            <Card data-testid="finance-venue-resource-card">
              <CardHeader>
                <CardTitle>{t("finance.overview.resourcePerformanceTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {model.resourcePerformance.slice(0, 5).map((res) => (
                  <div
                    key={res.resourceId}
                    className="flex items-center justify-between rounded-md border border-nx-line bg-nx-raised px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-nx-ink" dir="ltr">
                      {res.resourceId}
                    </span>
                    <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                      {formatFinanceMoney(res.collected, res.currencyCode, language)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
