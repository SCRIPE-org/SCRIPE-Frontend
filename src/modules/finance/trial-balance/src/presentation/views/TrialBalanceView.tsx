"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { FinanceNav } from "../../../../src/presentation/components/FinanceNav";
import type { TrialBalanceRow } from "../../domain/entities/TrialBalance";
import { useTrialBalanceViewModel } from "../viewmodels/useTrialBalanceViewModel";

/** Six-column legal-entity Trial Balance view with hierarchy rollup and General Ledger drill-down. */
export function TrialBalanceView() {
  const tenant = useActiveTenantIdSafe();
  return <TrialBalanceScope key={tenant ?? "no-tenant"} />;
}

function TrialBalanceScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.trialBalance");
  const { t, direction, language } = useI18n();
  const model = useTrialBalanceViewModel();

  if (!model.canView) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeTrialBalance.permission")}</AlertDescription></Alert></div>;
  }
  if (!model.canViewLegalEntities) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeTrialBalance.legalPermission")}</AlertDescription></Alert></div>;
  }

  const report = model.trialBalance.data;
  const currency = report?.currencyCode ?? "EGP";
  const branches = model.branches.data?.items ?? [];
  const departments = model.departments.data?.items ?? [];
  const dimLabel = (list: { id: string; code?: string | null; name?: string | null; nameEn?: string | null; nameAr?: string | null }[], id: string) => {
    const hit = list.find((x) => x.id === id);
    return hit ? (language === "ar" ? hit.nameAr : hit.nameEn) || hit.name || hit.code || id : id;
  };
  const ledgerHref = (row: TrialBalanceRow) => {
    const qs = new URLSearchParams({ legalEntityId: model.legalEntityId, accountingAccountId: row.accountingAccountId });
    if (model.accountingPeriodId) qs.set("accountingPeriodId", model.accountingPeriodId);
    if (model.fromDate) qs.set("fromDate", model.fromDate);
    if (model.toDate) qs.set("toDate", model.toDate);
    return `/finance/ledger?${qs.toString()}`;
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-nx-ink">{t("financeTrialBalance.title")}</h1>
          <p className="text-sm text-nx-ink-2">{t("financeTrialBalance.subtitle")}</p>
        </div>
        {report && (
          <Badge variant={report.isBalanced ? "default" : "destructive"}>
            {t(report.isBalanced ? "financeTrialBalance.balanced" : "financeTrialBalance.unbalanced")}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input className="w-full sm:w-52" aria-label={t("financeTrialBalance.legalSearch")} placeholder={t("financeTrialBalance.legalSearch")} value={model.entitySearch} onChange={(e) => model.changeEntitySearch(e.target.value)} />
        <Select value={model.legalEntityId} onValueChange={model.selectLegalEntity}>
          <SelectTrigger className="w-full sm:w-64" aria-label={t("financeTrialBalance.legalEntity")}><SelectValue placeholder={t("financeTrialBalance.chooseLegal")} /></SelectTrigger>
          <SelectContent>{model.legalEntities.data?.items.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={model.entityPage <= 1} onClick={() => model.changeEntityPage(model.entityPage - 1)}>{t("financeTrialBalance.previous")}</Button>
          <Button variant="outline" disabled={model.entityPage * 50 >= (model.legalEntities.data?.totalCount ?? 0)} onClick={() => model.changeEntityPage(model.entityPage + 1)}>{t("financeTrialBalance.next")}</Button>
        </div>
      </div>

      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) === 0 && !model.legalEntities.isLoading && (
        <EmptyState icon={Scale} title={t("financeTrialBalance.legalEntity")} description={t("financeTrialBalance.noLegalEntities")} />
      )}
      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) > 0 && (
        <EmptyState icon={Scale} title={t("financeTrialBalance.chooseLegal")} description={t("financeTrialBalance.chooseLegalHint")} />
      )}

      {model.legalEntityId && (
        <>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3 lg:grid-cols-6">
            <div className="space-y-1">
              <Label htmlFor="tb-year">{t("financeTrialBalance.fiscalYear")}</Label>
              <Input id="tb-year" type="number" dir="ltr" placeholder={t("financeTrialBalance.allYears")} value={model.fiscalYear} onChange={(e) => model.changeFiscalYear(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tb-period">{t("financeTrialBalance.period")}</Label>
              <Select value={model.accountingPeriodId || "all"} onValueChange={model.changePeriod}>
                <SelectTrigger id="tb-period" aria-label={t("financeTrialBalance.period")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("financeTrialBalance.allPeriods")}</SelectItem>
                  {model.periods.data?.items.map((p) => <SelectItem key={p.id} value={p.id}><bdi dir="ltr">{p.code}</bdi></SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="tb-from">{t("financeTrialBalance.fromDate")}</Label>
              <Input id="tb-from" type="date" dir="ltr" value={model.fromDate} onChange={(e) => model.changeFromDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tb-to">{t("financeTrialBalance.toDate")}</Label>
              <Input id="tb-to" type="date" dir="ltr" value={model.toDate} onChange={(e) => model.changeToDate(e.target.value)} />
            </div>
            {branches.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="tb-branch">{t("financeTrialBalance.branch")}</Label>
                <Select value={model.branchId || "all"} onValueChange={model.changeBranch}>
                  <SelectTrigger id="tb-branch" aria-label={t("financeTrialBalance.branch")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("financeTrialBalance.allBranches")}</SelectItem>
                    {branches.map((b) => <SelectItem key={b.id} value={b.id}>{dimLabel(branches, b.id)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {departments.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="tb-dept">{t("financeTrialBalance.department")}</Label>
                <Select value={model.departmentId || "all"} onValueChange={model.changeDepartment}>
                  <SelectTrigger id="tb-dept" aria-label={t("financeTrialBalance.department")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("financeTrialBalance.allDepartments")}</SelectItem>
                    {departments.map((d) => <SelectItem key={d.id} value={d.id}>{dimLabel(departments, d.id)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant={model.includeHierarchy ? "default" : "outline"} onClick={model.toggleIncludeHierarchy}>
              {t("financeTrialBalance.includeHierarchy")}
            </Button>
            <Button type="button" size="sm" variant={model.includeZeroBalances ? "default" : "outline"} onClick={model.toggleIncludeZero}>
              {t("financeTrialBalance.includeZero")}
            </Button>
          </div>

          {model.trialBalance.isError && <Alert variant="destructive"><AlertDescription>{t("financeTrialBalance.error")}</AlertDescription></Alert>}

          {report && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeTrialBalance.totalPeriodDebit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.totalPeriodDebit.toFixed(2)} {currency}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeTrialBalance.totalPeriodCredit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.totalPeriodCredit.toFixed(2)} {currency}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeTrialBalance.totalClosingDebit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.totalClosingDebit.toFixed(2)} {currency}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeTrialBalance.totalClosingCredit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.totalClosingCredit.toFixed(2)} {currency}</bdi></p>
                </div>
              </div>

              {report.rows.length === 0 ? (
                <EmptyState icon={Scale} title={t("financeTrialBalance.emptyTitle")} description={t("financeTrialBalance.emptyHint")} />
              ) : (
                <div className="overflow-x-auto rounded-nx-control border border-nx-line">
                  <table className="w-full text-sm">
                    <thead className="border-b border-nx-line bg-nx-surface-subtle text-start text-xs text-nx-ink-2">
                      <tr>
                        <th className="p-2 text-start">{t("financeTrialBalance.accountCode")}</th>
                        <th className="p-2 text-start">{t("financeTrialBalance.accountName")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.openingDebit")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.openingCredit")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.periodDebit")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.periodCredit")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.closingDebit")}</th>
                        <th className="p-2 text-end">{t("financeTrialBalance.closingCredit")}</th>
                        {model.canViewLedger && <th className="p-2 text-end">{t("financeTrialBalance.actions")}</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {report.rows.map((row: TrialBalanceRow) => (
                        <tr key={row.accountingAccountId} className={row.isPostable ? "border-b border-nx-line last:border-b-0" : "border-b border-nx-line bg-nx-surface-subtle font-medium"}>
                          <td className="p-2 font-mono"><bdi dir="ltr">{row.code}</bdi></td>
                          <td className="p-2" style={{ paddingInlineStart: `${8 + row.level * 16}px` }}>{language === "ar" ? row.nameAr : row.nameEn}</td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.openingDebit.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.openingCredit.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.periodDebit.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.periodCredit.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.closingDebit.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.closingCredit.toFixed(2)}</bdi></td>
                          {model.canViewLedger && (
                            <td className="p-2 text-end">
                              {row.isPostable && (
                                <Link href={ledgerHref(row)} className="text-xs font-medium text-nx-accent underline-offset-4 hover:underline">
                                  {t("financeTrialBalance.viewLedger")}
                                </Link>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t-2 border-nx-line bg-nx-surface-subtle font-semibold">
                      <tr>
                        <td className="p-2" colSpan={2}>{t("financeTrialBalance.totals")}</td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalOpeningDebit.toFixed(2)}</bdi></td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalOpeningCredit.toFixed(2)}</bdi></td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalPeriodDebit.toFixed(2)}</bdi></td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalPeriodCredit.toFixed(2)}</bdi></td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalClosingDebit.toFixed(2)}</bdi></td>
                        <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{report.totalClosingCredit.toFixed(2)}</bdi></td>
                        {model.canViewLedger && <td className="p-2 text-end text-nx-ink-2">-</td>}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
