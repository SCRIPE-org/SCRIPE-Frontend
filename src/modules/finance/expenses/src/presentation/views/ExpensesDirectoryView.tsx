"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Edit2, Eye, PlusCircle } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import {
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
  type ExpensePaymentStatus,
  type ExpenseStatus,
} from "../../domain/entities/Expense";
import { ExpensePaymentStatusBadge, ExpenseStatusBadge } from "../components/ExpenseStatusBadges";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import {
  useExpensesListQuery,
  useExpenseWorkspaceState,
} from "../viewmodels/useExpensesViewModel";

export function ExpensesDirectoryView({ initialLegalEntityId }: { initialLegalEntityId?: string }) {
  const { t, language } = useI18n();
  const canCreate = usePermission(FINANCE_PERMISSIONS.EXPENSES_CREATE);
  const canUpdate = usePermission(FINANCE_PERMISSIONS.EXPENSES_UPDATE);

  const ws = useExpenseWorkspaceState(initialLegalEntityId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [categoryId, setCategoryId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<string>("expenseDate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const listQuery = useExpensesListQuery(ws.legalEntityId, page, 20, search, {
    status: statusFilter !== "all" ? (Number(statusFilter) as ExpenseStatus) : undefined,
    paymentStatus: paymentFilter !== "all" ? (Number(paymentFilter) as ExpensePaymentStatus) : undefined,
    categoryId: categoryId || undefined,
    branchId: branchId || undefined,
    departmentId: departmentId || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    sortDirection,
  });

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDirection("desc");
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPaymentFilter("all");
    setCategoryId("");
    setBranchId("");
    setDepartmentId("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const resolveBranch = (id?: string | null) => {
    if (!id) return t("financeExpenses.unassigned");
    const m = ws.branches.find((b) => b.id === id);
    return m ? m.name || m.code || id : id;
  };

  const resolveDept = (id?: string | null) => {
    if (!id) return t("financeExpenses.unassigned");
    const m = ws.departments.find((d) => d.id === id);
    return m ? (language === "ar" ? m.nameAr : m.nameEn) || m.name || id : id;
  };

  const items = listQuery.data?.items ?? [];
  const totalCount = listQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 20));
  const suffix = ws.legalEntityId ? `?legalEntityId=${encodeURIComponent(ws.legalEntityId)}` : "";

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
    >
      <div className="space-y-4">
        <Card className="border-nx-line bg-nx-surface p-4 space-y-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Input
              dir="auto"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("financeExpenses.searchPlaceholder")}
              className="w-full border-nx-line bg-nx-surface text-nx-ink md:max-w-md"
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={resetFilters}>
                {t("financeExpenses.resetFilters")}
              </Button>
              {canCreate && ws.legalEntityId && (
                <Button size="sm" asChild>
                  <Link href={`/finance/expenses/new${suffix}`}>
                    <PlusCircle className="me-1.5 size-4" />
                    {t("financeExpenses.nav.create")}
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.status")}</Label>
              <Select
                value={statusFilter}
                onValueChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("financeExpenses.allStatuses")}</SelectItem>
                  {Object.values(EXPENSE_STATUS).map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {t(`financeExpenses.statuses.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.paymentStatus")}</Label>
              <Select
                value={paymentFilter}
                onValueChange={(v) => {
                  setPaymentFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("financeExpenses.allPaymentStatuses")}</SelectItem>
                  {Object.values(EXPENSE_PAYMENT_STATUS).map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {t(`financeExpenses.paymentStatuses.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.category")}</Label>
              <Select
                value={categoryId || "__all__"}
                onValueChange={(v) => {
                  setCategoryId(v === "__all__" ? "" : v);
                  setPage(1);
                }}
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
                  setPage(1);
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
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.dateFrom")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs text-nx-ink-3">{t("financeExpenses.dateTo")}</Label>
              <Input
                type="date"
                dir="ltr"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>
        </Card>

        <Card className="border-nx-line bg-nx-surface p-4">
          {listQuery.isLoading ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.loading")}</p>
          ) : listQuery.isError ? (
            <p className="text-sm text-destructive">{t("financeExpenses.error")}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.noData")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-start text-sm">
                <thead>
                  <tr className="border-b border-nx-line text-xs text-nx-ink-3">
                    <th className="py-2 text-start font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("expenseNumber")}
                        className="inline-flex items-center gap-1 hover:text-nx-ink"
                      >
                        {t("financeExpenses.fields.expenseNumber")}
                        <ArrowUpDown className="size-3" />
                      </button>
                    </th>
                    <th className="py-2 text-start font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("expenseDate")}
                        className="inline-flex items-center gap-1 hover:text-nx-ink"
                      >
                        {t("financeExpenses.fields.expenseDate")}
                        <ArrowUpDown className="size-3" />
                      </button>
                    </th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.category")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.description")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.branch")}</th>
                    <th className="py-2 text-end font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort("totalAmount")}
                        className="inline-flex items-center gap-1 hover:text-nx-ink"
                      >
                        {t("financeExpenses.fields.totalAmount")}
                        <ArrowUpDown className="size-3" />
                      </button>
                    </th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.status")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.paymentStatus")}</th>
                    <th className="py-2 text-end font-medium">{t("finance.receivables.columns.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row.id} className="border-b border-nx-line/60 last:border-b-0">
                      <td className="py-2.5">
                        <Link
                          href={`/finance/expenses/${encodeURIComponent(row.id)}`}
                          aria-label={row.expenseNumber}
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          <bdi dir="ltr">{row.expenseNumber}</bdi>
                        </Link>
                      </td>
                      <td className="py-2.5">
                        <bdi dir="ltr" className="font-mono text-xs text-nx-ink-2">{row.expenseDate}</bdi>
                      </td>
                      <td className="py-2.5 text-nx-ink">
                        {language === "ar" ? row.categoryNameAr : row.categoryNameEn}
                      </td>
                      <td className="max-w-xs py-2.5">
                        <p className="truncate font-medium text-nx-ink" dir="auto">{row.description}</p>
                        {row.payeeName && (
                          <p className="truncate text-xs text-nx-ink-3" dir="auto">{row.payeeName}</p>
                        )}
                      </td>
                      <td className="py-2.5 text-xs text-nx-ink-2">
                        <div>{resolveBranch(row.branchId)}</div>
                        <div className="text-nx-ink-3">{resolveDept(row.departmentId)}</div>
                      </td>
                      <td className="py-2.5 text-end">
                        <bdi dir="ltr" className="font-mono tabular-nums font-medium text-nx-ink">
                          {row.totalAmount.toFixed(2)} {row.currencyCode}
                        </bdi>
                      </td>
                      <td className="py-2.5">
                        <ExpenseStatusBadge status={row.status} />
                      </td>
                      <td className="py-2.5">
                        <ExpensePaymentStatusBadge status={row.paymentStatus} />
                      </td>
                      <td className="py-2.5 text-end">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" asChild>
                            <Link href={`/finance/expenses/${encodeURIComponent(row.id)}`}>
                              <Eye className="me-1 size-3.5" />
                              {t("financeExpenses.details.title")}
                            </Link>
                          </Button>
                          {row.status === EXPENSE_STATUS.Draft && canUpdate && (
                            <Button variant="outline" size="sm" asChild>
                              <Link href={`/finance/expenses/${encodeURIComponent(row.id)}/edit`}>
                                <Edit2 className="me-1 size-3.5" />
                                {t("financeExpenses.details.editAction")}
                              </Link>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-nx-ink-3">
              <span>{t("financeExpenses.pageOf", { page, total: totalPages })}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  {t("financeExpenses.previous")}
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  {t("financeExpenses.next")}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </ExpenseWorkspaceFrame>
  );
}
