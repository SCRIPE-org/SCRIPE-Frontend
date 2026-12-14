"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { useI18n } from "@core/providers/i18n-provider";
import type { ExpenseReportBucket } from "../../domain/entities/Expense";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import { useExpenseReportsQuery, useExpenseWorkspaceState } from "../viewmodels/useExpensesViewModel";

function ReportBucketTable({
  rows,
  currency,
  labelTitle,
  language,
  t,
}: {
  rows: ExpenseReportBucket[];
  currency: string;
  labelTitle: string;
  language: string;
  t: (k: string) => string;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-nx-ink-3">{t("financeExpenses.noData")}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] text-start text-sm">
        <thead>
          <tr className="border-b border-nx-line text-xs text-nx-ink-3">
            <th className="py-2 text-start font-medium">{labelTitle}</th>
            <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalCount")}</th>
            <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalAmount")}</th>
            <th className="py-2 text-end font-medium">{t("financeExpenses.reports.postedAmount")}</th>
            <th className="py-2 text-end font-medium">{t("financeExpenses.reports.paidAmount")}</th>
            <th className="py-2 text-end font-medium">{t("financeExpenses.reports.outstandingAmount")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-nx-line/60 last:border-b-0">
              <td className="py-2.5 font-medium text-nx-ink">
                {language === "ar" ? r.labelAr : r.labelEn}
              </td>
              <td className="py-2.5 text-end font-mono tabular-nums text-nx-ink-2">{r.count}</td>
              <td className="py-2.5 text-end">
                <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink">
                  {r.totalAmount.toFixed(2)} {currency}
                </bdi>
              </td>
              <td className="py-2.5 text-end">
                <bdi dir="ltr" className="font-mono tabular-nums font-medium text-nx-ink">
                  {r.postedAmount.toFixed(2)} {currency}
                </bdi>
              </td>
              <td className="py-2.5 text-end">
                <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink-2">
                  {r.paidAmount.toFixed(2)} {currency}
                </bdi>
              </td>
              <td className="py-2.5 text-end">
                <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink-2">
                  {r.outstandingAmount.toFixed(2)} {currency}
                </bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ExpenseReportsView({ initialLegalEntityId }: { initialLegalEntityId?: string }) {
  const { t, language } = useI18n();
  const ws = useExpenseWorkspaceState(initialLegalEntityId);

  const [categoryId, setCategoryId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const reportsQuery = useExpenseReportsQuery({
    legalEntityId: ws.legalEntityId || undefined,
    categoryId: categoryId || undefined,
    branchId: branchId || undefined,
    departmentId: departmentId || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const data = reportsQuery.data;
  const currency = data?.currencyCode ?? "EGP";

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
    >
      <div className="space-y-4">
        <Alert>
          <AlertDescription>{t("financeExpenses.reports.reconciledNote")}</AlertDescription>
        </Alert>

        <Card className="border-nx-line bg-nx-surface p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.category")}</Label>
              <Select
                value={categoryId || "__all__"}
                onValueChange={(v) => setCategoryId(v === "__all__" ? "" : v)}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">{t("financeExpenses.allCategories")}</SelectItem>
                  {ws.categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.code} · {language === "ar" ? c.nameAr : c.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.branch")}</Label>
              <Select
                value={branchId || "__all__"}
                onValueChange={(v) => {
                  setBranchId(v === "__all__" ? "" : v);
                  setDepartmentId("");
                }}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">{t("financeExpenses.allBranches")}</SelectItem>
                  {ws.branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name ?? b.code ?? b.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.department")}</Label>
              <Select
                value={departmentId || "__all__"}
                onValueChange={(v) => setDepartmentId(v === "__all__" ? "" : v)}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">{t("financeExpenses.allDepartments")}</SelectItem>
                  {ws.departments
                    .filter((d) => !branchId || !d.branchId || d.branchId === branchId)
                    .map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {(language === "ar" ? d.nameAr : d.nameEn) || d.name || d.id}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.dateFrom")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.dateTo")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>
        </Card>

        {data && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card className="border-nx-line bg-nx-surface p-4">
              <p className="text-xs text-nx-ink-3">{t("financeExpenses.reports.postedAmount")}</p>
              <p className="text-lg font-bold text-nx-ink">
                <bdi dir="ltr" className="font-mono tabular-nums">
                  {data.postedAmount.toFixed(2)} {currency}
                </bdi>
              </p>
            </Card>
            <Card className="border-nx-line bg-nx-surface p-4">
              <p className="text-xs text-nx-ink-3">{t("financeExpenses.reports.paidAmount")}</p>
              <p className="text-lg font-bold text-nx-ink">
                <bdi dir="ltr" className="font-mono tabular-nums">
                  {data.paidAmount.toFixed(2)} {currency}
                </bdi>
              </p>
            </Card>
            <Card className="border-nx-line bg-nx-surface p-4">
              <p className="text-xs text-nx-ink-3">{t("financeExpenses.reports.outstandingAmount")}</p>
              <p className="text-lg font-bold text-nx-ink">
                <bdi dir="ltr" className="font-mono tabular-nums">
                  {data.outstandingAmount.toFixed(2)} {currency}
                </bdi>
              </p>
            </Card>
          </div>
        )}

        <Card className="border-nx-line bg-nx-surface p-4">
          {reportsQuery.isLoading ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.loading")}</p>
          ) : reportsQuery.isError || !data ? (
            <p className="text-sm text-destructive">{t("financeExpenses.error")}</p>
          ) : (
            <Tabs defaultValue="category" className="space-y-4">
              <TabsList className="flex flex-wrap h-auto">
                <TabsTrigger value="category">{t("financeExpenses.reports.byCategory")}</TabsTrigger>
                <TabsTrigger value="branch">{t("financeExpenses.reports.byBranch")}</TabsTrigger>
                <TabsTrigger value="department">{t("financeExpenses.reports.byDepartment")}</TabsTrigger>
                <TabsTrigger value="legal">{t("financeExpenses.reports.byLegalEntity")}</TabsTrigger>
                <TabsTrigger value="monthly">{t("financeExpenses.reports.monthlyTrend")}</TabsTrigger>
              </TabsList>

              <TabsContent value="category">
                <ReportBucketTable rows={data.byCategory} currency={currency} labelTitle={t("financeExpenses.fields.category")} language={language} t={t} />
              </TabsContent>
              <TabsContent value="branch">
                <ReportBucketTable rows={data.byBranch} currency={currency} labelTitle={t("financeExpenses.fields.branch")} language={language} t={t} />
              </TabsContent>
              <TabsContent value="department">
                <ReportBucketTable rows={data.byDepartment} currency={currency} labelTitle={t("financeExpenses.fields.department")} language={language} t={t} />
              </TabsContent>
              <TabsContent value="legal">
                <ReportBucketTable rows={data.byLegalEntity} currency={currency} labelTitle={t("financeExpenses.legalEntity")} language={language} t={t} />
              </TabsContent>
              <TabsContent value="monthly">
                {data.monthly.length === 0 ? (
                  <p className="text-sm text-nx-ink-3">{t("financeExpenses.noData")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-start text-sm">
                      <thead>
                        <tr className="border-b border-nx-line text-xs text-nx-ink-3">
                          <th className="py-2 text-start font-medium">{t("financeExpenses.reports.month")}</th>
                          <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalCount")}</th>
                          <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalAmount")}</th>
                          <th className="py-2 text-end font-medium">{t("financeExpenses.reports.paidAmount")}</th>
                          <th className="py-2 text-end font-medium">{t("financeExpenses.reports.outstandingAmount")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.monthly.map((m) => (
                          <tr key={m.monthKey} className="border-b border-nx-line/60 last:border-b-0">
                            <td className="py-2.5 font-mono text-nx-ink"><bdi dir="ltr">{m.monthKey}</bdi></td>
                            <td className="py-2.5 text-end font-mono tabular-nums">{m.count}</td>
                            <td className="py-2.5 text-end"><bdi dir="ltr" className="font-mono tabular-nums">{m.totalAmount.toFixed(2)} {currency}</bdi></td>
                            <td className="py-2.5 text-end"><bdi dir="ltr" className="font-mono tabular-nums">{m.paidAmount.toFixed(2)} {currency}</bdi></td>
                            <td className="py-2.5 text-end"><bdi dir="ltr" className="font-mono tabular-nums">{m.outstandingAmount.toFixed(2)} {currency}</bdi></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </Card>
      </div>
    </ExpenseWorkspaceFrame>
  );
}
