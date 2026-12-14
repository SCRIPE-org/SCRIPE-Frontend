"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, FileCheck2, PlusCircle, Receipt, Wallet } from "lucide-react";
import { Card } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import { useExpenseReportsQuery, useExpenseWorkspaceState } from "../viewmodels/useExpensesViewModel";

function formatMoney(amount: number, currency: string, language: string) {
  return `${amount.toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export function ExpensesOverviewView({ initialLegalEntityId }: { initialLegalEntityId?: string }) {
  const { t, language } = useI18n();
  const canCreate = usePermission(FINANCE_PERMISSIONS.EXPENSES_CREATE);
  const ws = useExpenseWorkspaceState(initialLegalEntityId);

  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const reportsQuery = useExpenseReportsQuery({
    legalEntityId: ws.legalEntityId || undefined,
    branchId: branchId || undefined,
    departmentId: departmentId || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });

  const data = reportsQuery.data;
  const currency = data?.currencyCode ?? "EGP";

  const kpis = [
    {
      key: "total",
      label: t("financeExpenses.kpis.totalExpenses"),
      value: formatMoney(data?.totalAmount ?? 0, currency, language),
      count: t("financeExpenses.kpis.countLabel", { count: data?.totalCount ?? 0 }),
      icon: Receipt,
    },
    {
      key: "approved",
      label: t("financeExpenses.kpis.approvedExpenses"),
      value: formatMoney(data?.approvedAmount ?? 0, currency, language),
      count: t("financeExpenses.kpis.countLabel", { count: data?.approvedCount ?? 0 }),
      icon: CheckCircle2,
    },
    {
      key: "pending",
      label: t("financeExpenses.kpis.pendingApproval"),
      value: formatMoney(data?.pendingApprovalAmount ?? 0, currency, language),
      count: t("financeExpenses.kpis.countLabel", { count: data?.pendingApprovalCount ?? 0 }),
      icon: Clock,
    },
    {
      key: "outstanding",
      label: t("financeExpenses.kpis.outstandingExpenses"),
      value: formatMoney(data?.outstandingAmount ?? 0, currency, language),
      count: t("financeExpenses.kpis.countLabel", { count: data?.outstandingCount ?? 0 }),
      icon: Wallet,
    },
    {
      key: "paid",
      label: t("financeExpenses.kpis.paidExpenses"),
      value: formatMoney(data?.paidAmount ?? 0, currency, language),
      count: t("financeExpenses.kpis.countLabel", { count: data?.paidCount ?? 0 }),
      icon: FileCheck2,
    },
  ];

  const suffix = ws.legalEntityId ? `?legalEntityId=${encodeURIComponent(ws.legalEntityId)}` : "";

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
    >
      <div className="space-y-5">
        <Card className="border-nx-line bg-nx-surface p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-2">{t("financeExpenses.fields.branch")}</Label>
              <Select
                value={branchId || "__all__"}
                onValueChange={(v) => {
                  const next = v === "__all__" ? "" : v;
                  setBranchId(next);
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
              <Label className="text-xs text-nx-ink-2">{t("financeExpenses.fields.department")}</Label>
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
              <Label className="text-xs text-nx-ink-2">{t("financeExpenses.dateFrom")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-2">{t("financeExpenses.dateTo")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="flex flex-wrap items-end justify-start gap-2 lg:justify-end">
              {canCreate && (
                <Button asChild className="w-full sm:w-auto">
                  <Link href={`/finance/expenses/new${suffix}`}>
                    <PlusCircle className="me-1.5 size-4" />
                    {t("financeExpenses.nav.create")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {kpis.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.key} className="border-nx-line bg-nx-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-nx-ink-3">{item.label}</p>
                    <p className="text-lg font-bold text-nx-ink">
                      <bdi dir="ltr" className="font-mono tabular-nums">{item.value}</bdi>
                    </p>
                    <p className="text-xs text-nx-ink-3">{item.count}</p>
                  </div>
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-nx-ink-3" />
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="border-nx-line bg-nx-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-nx-ink">
                {t("financeExpenses.reports.byCategory")}
              </h2>
              <p className="text-xs text-nx-ink-3">{t("financeExpenses.reports.reconciledNote")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/finance/expenses/directory${suffix}`}>
                  {t("financeExpenses.nav.directory")}
                  <ArrowRight className="ms-1.5 size-3.5 rtl:rotate-180" />
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/finance/expenses/reports${suffix}`}>
                  {t("financeExpenses.nav.reports")}
                </Link>
              </Button>
            </div>
          </div>

          {reportsQuery.isLoading ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.loading")}</p>
          ) : reportsQuery.isError ? (
            <p className="text-sm text-destructive">{t("financeExpenses.error")}</p>
          ) : !data || data.byCategory.length === 0 ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.noData")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-start text-sm">
                <thead>
                  <tr className="border-b border-nx-line text-xs text-nx-ink-3">
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.category")}</th>
                    <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalCount")}</th>
                    <th className="py-2 text-end font-medium">{t("financeExpenses.reports.totalAmount")}</th>
                    <th className="py-2 text-end font-medium">{t("financeExpenses.reports.paidAmount")}</th>
                    <th className="py-2 text-end font-medium">{t("financeExpenses.reports.outstandingAmount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byCategory.map((bucket) => (
                    <tr key={bucket.key} className="border-b border-nx-line/60 last:border-b-0">
                      <td className="py-2.5 font-medium text-nx-ink">
                        {language === "ar" ? bucket.labelAr : bucket.labelEn}
                      </td>
                      <td className="py-2.5 text-end font-mono tabular-nums text-nx-ink-2">
                        {bucket.count}
                      </td>
                      <td className="py-2.5 text-end">
                        <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink">
                          {formatMoney(bucket.totalAmount, currency, language)}
                        </bdi>
                      </td>
                      <td className="py-2.5 text-end">
                        <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink-2">
                          {formatMoney(bucket.paidAmount, currency, language)}
                        </bdi>
                      </td>
                      <td className="py-2.5 text-end">
                        <bdi dir="ltr" className="font-mono tabular-nums text-nx-ink-2">
                          {formatMoney(bucket.outstandingAmount, currency, language)}
                        </bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </ExpenseWorkspaceFrame>
  );
}
