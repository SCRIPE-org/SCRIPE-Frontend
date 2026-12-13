"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { EmptyState } from "@core/ui/empty-state";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { FinanceNav } from "../../../../src/presentation/components/FinanceNav";
import type { GeneralLedgerMovement } from "../../domain/entities/GeneralLedger";
import { useGeneralLedgerViewModel } from "../viewmodels/useGeneralLedgerViewModel";

/** General Ledger report view displaying dynamic posted balances and entry drill-downs. */
export function GeneralLedgerView() {
  const tenant = useActiveTenantIdSafe();
  return (
    <Suspense fallback={null}>
      <GeneralLedgerScope key={tenant ?? "no-tenant"} />
    </Suspense>
  );
}

function GeneralLedgerScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.ledger");
  const { t, direction, language } = useI18n();
  const params = useSearchParams();
  const [drillEntryId, setDrillEntryId] = useState<string | null>(null);

  const model = useGeneralLedgerViewModel(
    {
      legalEntityId: params.get("legalEntityId") ?? undefined,
      accountingAccountId: params.get("accountingAccountId") ?? undefined,
      accountingPeriodId: params.get("accountingPeriodId") ?? undefined,
      fromDate: params.get("fromDate") ?? undefined,
      toDate: params.get("toDate") ?? undefined,
    },
    drillEntryId,
  );

  if (!model.canView) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeLedger.permission")}</AlertDescription></Alert></div>;
  }
  if (!model.canViewLegalEntities) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeLedger.legalPermission")}</AlertDescription></Alert></div>;
  }

  const report = model.ledger.data;
  const currency = report?.currencyCode ?? "EGP";
  const branches = model.branches.data?.items ?? [];
  const departments = model.departments.data?.items ?? [];
  const dimLabel = (list: { id: string; code?: string | null; name?: string | null; nameEn?: string | null; nameAr?: string | null }[], id?: string | null) => {
    if (!id) return null;
    const hit = list.find((x) => x.id === id);
    return hit ? (language === "ar" ? hit.nameAr : hit.nameEn) || hit.name || hit.code || id : id;
  };
  const balanceSide = (amount: number, normalBalance: number) => {
    const isCredit = normalBalance === 2 ? amount >= 0 : amount < 0;
    return `${Math.abs(amount).toFixed(2)} ${currency} (${t(isCredit ? "financeLedger.creditSide" : "financeLedger.debitSide")})`;
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />

      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-nx-ink">{t("financeLedger.title")}</h1>
        <p className="text-sm text-nx-ink-2">{t("financeLedger.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input className="w-full sm:w-52" aria-label={t("financeLedger.legalSearch")} placeholder={t("financeLedger.legalSearch")} value={model.entitySearch} onChange={(e) => model.changeEntitySearch(e.target.value)} />
        <Select value={model.legalEntityId} onValueChange={model.selectLegalEntity}>
          <SelectTrigger className="w-full sm:w-64" aria-label={t("financeLedger.legalEntity")}><SelectValue placeholder={t("financeLedger.chooseLegal")} /></SelectTrigger>
          <SelectContent>{model.legalEntities.data?.items.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={model.entityPage <= 1} onClick={() => model.changeEntityPage(model.entityPage - 1)}>{t("financeLedger.previous")}</Button>
          <Button variant="outline" disabled={model.entityPage * 50 >= (model.legalEntities.data?.totalCount ?? 0)} onClick={() => model.changeEntityPage(model.entityPage + 1)}>{t("financeLedger.next")}</Button>
        </div>
      </div>

      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) === 0 && !model.legalEntities.isLoading && (
        <EmptyState icon={BookOpen} title={t("financeLedger.legalEntity")} description={t("financeLedger.noLegalEntities")} />
      )}
      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) > 0 && (
        <EmptyState icon={BookOpen} title={t("financeLedger.chooseLegal")} description={t("financeLedger.chooseLegalHint")} />
      )}

      {model.legalEntityId && (
        <>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3 lg:grid-cols-6">
            <div className="space-y-1">
              <Label htmlFor="gl-account">{t("financeLedger.account")}</Label>
              <Select value={model.accountingAccountId} onValueChange={model.selectAccount}>
                <SelectTrigger id="gl-account" aria-label={t("financeLedger.account")}><SelectValue placeholder={t("financeLedger.chooseAccount")} /></SelectTrigger>
                <SelectContent>
                  {model.accounts.data?.items.map((a) => (
                    <SelectItem key={a.id} value={a.id}><bdi dir="ltr">{a.code}</bdi> · {language === "ar" ? a.nameAr : a.nameEn}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="gl-period">{t("financeLedger.period")}</Label>
              <Select value={model.accountingPeriodId || "all"} onValueChange={model.changePeriod}>
                <SelectTrigger id="gl-period" aria-label={t("financeLedger.period")}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("financeLedger.allPeriods")}</SelectItem>
                  {model.periods.data?.items.map((p) => <SelectItem key={p.id} value={p.id}><bdi dir="ltr">{p.code}</bdi></SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="gl-from">{t("financeLedger.fromDate")}</Label>
              <Input id="gl-from" type="date" dir="ltr" value={model.fromDate} onChange={(e) => model.changeFromDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gl-to">{t("financeLedger.toDate")}</Label>
              <Input id="gl-to" type="date" dir="ltr" value={model.toDate} onChange={(e) => model.changeToDate(e.target.value)} />
            </div>
            {branches.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="gl-branch">{t("financeLedger.branch")}</Label>
                <Select value={model.branchId || "all"} onValueChange={model.changeBranch}>
                  <SelectTrigger id="gl-branch" aria-label={t("financeLedger.branch")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("financeLedger.allBranches")}</SelectItem>
                    {branches.map((b) => <SelectItem key={b.id} value={b.id}>{dimLabel(branches, b.id)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {departments.length > 0 && (
              <div className="space-y-1">
                <Label htmlFor="gl-dept">{t("financeLedger.department")}</Label>
                <Select value={model.departmentId || "all"} onValueChange={model.changeDepartment}>
                  <SelectTrigger id="gl-dept" aria-label={t("financeLedger.department")}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t("financeLedger.allDepartments")}</SelectItem>
                    {departments.map((d) => <SelectItem key={d.id} value={d.id}>{dimLabel(departments, d.id)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {!model.accountingAccountId && (
            <EmptyState icon={BookOpen} title={t("financeLedger.account")} description={t("financeLedger.chooseAccountHint")} />
          )}

          {model.accountingAccountId && model.ledger.isError && (
            <Alert variant="destructive"><AlertDescription>{t("financeLedger.error")}</AlertDescription></Alert>
          )}

          {report && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeLedger.openingBalance")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{balanceSide(report.openingBalance, report.normalBalance)}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeLedger.periodDebit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.periodDebitTotal.toFixed(2)} {currency}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeLedger.periodCredit")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{report.periodCreditTotal.toFixed(2)} {currency}</bdi></p>
                </div>
                <div className="rounded-nx-control border border-nx-line bg-nx-surface-subtle p-3">
                  <p className="text-xs text-nx-ink-2">{t("financeLedger.closingBalance")}</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-nx-ink"><bdi dir="ltr">{balanceSide(report.closingBalance, report.normalBalance)}</bdi></p>
                </div>
              </div>

              <Input className="w-full sm:w-80" aria-label={t("financeLedger.search")} placeholder={t("financeLedger.search")} value={model.search} onChange={(e) => model.changeSearch(e.target.value)} />

              {report.items.length === 0 ? (
                <EmptyState icon={BookOpen} title={t("financeLedger.emptyTitle")} description={t("financeLedger.emptyHint")} />
              ) : (
                <div className="overflow-x-auto rounded-nx-control border border-nx-line">
                  <table className="w-full text-sm">
                    <thead className="border-b border-nx-line bg-nx-surface-subtle text-start text-xs text-nx-ink-2">
                      <tr>
                        <th className="p-2 text-start">{t("financeLedger.entryDate")}</th>
                        <th className="p-2 text-start">{t("financeLedger.entryNumber")}</th>
                        <th className="p-2 text-start">{t("financeLedger.description")}</th>
                        <th className="p-2 text-start">{t("financeLedger.reference")}</th>
                        <th className="p-2 text-end">{t("financeLedger.debit")}</th>
                        <th className="p-2 text-end">{t("financeLedger.credit")}</th>
                        <th className="p-2 text-end">{t("financeLedger.runningBalance")}</th>
                        <th className="p-2 text-end">{t("financeLedger.actions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.items.map((row: GeneralLedgerMovement) => (
                        <tr key={row.journalLineId} className="border-b border-nx-line last:border-b-0">
                          <td className="p-2 font-mono"><bdi dir="ltr">{row.entryDate}</bdi></td>
                          <td className="p-2 font-mono"><bdi dir="ltr">{row.entryNumber}</bdi></td>
                          <td className="p-2">{row.lineDescription || row.description}</td>
                          <td className="p-2 font-mono text-xs text-nx-ink-2"><bdi dir="ltr">{row.reference || row.sourceReference || "-"}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.debitAmount.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono tabular-nums"><bdi dir="ltr">{row.creditAmount.toFixed(2)}</bdi></td>
                          <td className="p-2 text-end font-mono font-medium tabular-nums"><bdi dir="ltr">{balanceSide(row.runningBalance, report.normalBalance)}</bdi></td>
                          <td className="p-2 text-end">
                            <Button size="sm" variant="outline" onClick={() => setDrillEntryId(row.journalEntryId)}>{t("financeLedger.viewEntry")}</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {report.totalCount > report.pageSize && (
                <div className="flex items-center justify-end gap-2">
                  <Button variant="outline" disabled={model.page <= 1} onClick={() => model.changePage(model.page - 1)}>{t("financeLedger.previous")}</Button>
                  <Button variant="outline" disabled={model.page * report.pageSize >= report.totalCount} onClick={() => model.changePage(model.page + 1)}>{t("financeLedger.next")}</Button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <Dialog open={Boolean(drillEntryId)} onOpenChange={(open) => { if (!open) setDrillEntryId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("financeLedger.entryDetails")}</DialogTitle>
            <DialogDescription><bdi dir="ltr" className="font-mono">{model.entryDetail.data?.entryNumber ?? ""}</bdi></DialogDescription>
          </DialogHeader>
          {model.entryDetail.isLoading && <p className="text-sm text-nx-ink-2">{t("financeLedger.loadingDetails")}</p>}
          {model.entryDetail.data && (
            <div className="space-y-3 text-sm text-nx-ink">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><bdi dir="ltr" className="font-mono">{model.entryDetail.data.entryDate}</bdi> · {model.entryDetail.data.description}</span>
                <Badge variant="secondary">{t(model.entryDetail.data.status === 3 ? "financeLedger.statusReversed" : "financeLedger.statusPosted")}</Badge>
              </div>
              <div className="space-y-2 rounded-nx-control border border-nx-line p-3">
                <p className="font-medium">{t("financeLedger.lines")}</p>
                {model.entryDetail.data.lines.map((line) => (
                  <div key={line.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-nx-line pt-2 text-xs">
                    <span><bdi dir="ltr" className="font-mono">{line.accountCode}</bdi> · {language === "ar" ? line.accountNameAr : line.accountNameEn}</span>
                    <span dir="ltr" className="font-mono tabular-nums">{line.debitAmount.toFixed(2)} / {line.creditAmount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
