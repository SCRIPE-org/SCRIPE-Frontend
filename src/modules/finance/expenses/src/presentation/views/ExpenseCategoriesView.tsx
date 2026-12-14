"use client";

import { useState, type FormEvent } from "react";
import { Edit2, PlusCircle } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import type { ExpenseCategory } from "../../domain/entities/Expense";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import {
  useExpenseCategoriesQuery,
  useExpenseMutations,
  useExpenseWorkspaceState,
} from "../viewmodels/useExpensesViewModel";

export function ExpenseCategoriesView({ initialLegalEntityId }: { initialLegalEntityId?: string }) {
  const { t, language } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const canManage = usePermission(FINANCE_PERMISSIONS.EXPENSE_CATEGORIES_MANAGE);

  const ws = useExpenseWorkspaceState(initialLegalEntityId);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const isActiveParam =
    activeFilter === "active" ? true : activeFilter === "inactive" ? false : undefined;
  const listQuery = useExpenseCategoriesQuery(ws.legalEntityId, page, search, isActiveParam);
  const { createCategory, updateCategory, toggleCategoryStatus } = useExpenseMutations();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseCategory | null>(null);
  const [code, setCode] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [description, setDescription] = useState("");
  const [parentCategoryId, setParentCategoryId] = useState("");
  const [defaultExpenseAccountId, setDefaultExpenseAccountId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const expenseAccounts = ws.accounts.filter((a) => a.accountType === 5 && a.isActive && a.isPostable);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setNameEn("");
    setNameAr("");
    setDescription("");
    setParentCategoryId("");
    setDefaultExpenseAccountId(expenseAccounts[0]?.id ?? "");
    setIsActive(true);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (cat: ExpenseCategory) => {
    setEditing(cat);
    setCode(cat.code);
    setNameEn(cat.nameEn);
    setNameAr(cat.nameAr);
    setDescription(cat.description ?? "");
    setParentCategoryId(cat.parentCategoryId ?? "");
    setDefaultExpenseAccountId(cat.defaultExpenseAccountId);
    setIsActive(cat.isActive);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameEn.trim() || !nameAr.trim() || !defaultExpenseAccountId) {
      setFormError(t("financeExpenses.categories.validationRequired"));
      return;
    }

    setFormError(null);
    try {
      if (editing) {
        await updateCategory.mutateAsync({
          id: editing.id,
          input: {
            legalEntityId: ws.legalEntityId,
            code: code.trim(),
            nameEn: nameEn.trim(),
            nameAr: nameAr.trim(),
            description: description.trim() || null,
            parentCategoryId: parentCategoryId || null,
            defaultExpenseAccountId,
            isActive,
            rowVersion: editing.rowVersion,
          },
        });
      } else {
        await createCategory.mutateAsync({
          legalEntityId: ws.legalEntityId,
          code: code.trim(),
          nameEn: nameEn.trim(),
          nameAr: nameAr.trim(),
          description: description.trim() || null,
          parentCategoryId: parentCategoryId || null,
          defaultExpenseAccountId,
          isActive,
        });
      }
      success(t("financeExpenses.messages.categorySaved"));
      setDialogOpen(false);
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
  };

  const handleToggle = async (cat: ExpenseCategory) => {
    try {
      await toggleCategoryStatus.mutateAsync({
        id: cat.id,
        isActive: !cat.isActive,
        rowVersion: cat.rowVersion,
      });
      success(t("financeExpenses.messages.categorySaved"));
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
  };

  const items = listQuery.data?.items ?? [];
  const totalCount = listQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 50));

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses || canManage}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
    >
      <div className="space-y-4">
        <Card className="border-nx-line bg-nx-surface p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 flex-wrap gap-3">
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t("financeExpenses.categories.code")}
                className="w-full border-nx-line bg-nx-surface text-nx-ink sm:w-64"
              />
              <Select
                value={activeFilter}
                onValueChange={(v) => {
                  setActiveFilter(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full border-nx-line bg-nx-surface text-nx-ink sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("financeExpenses.all")}</SelectItem>
                  <SelectItem value="active">{t("financeExpenses.categories.active")}</SelectItem>
                  <SelectItem value="inactive">{t("financeExpenses.categories.inactive")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {canManage && ws.legalEntityId && (
              <Button onClick={openCreate} className="w-full md:w-auto">
                <PlusCircle className="me-1.5 size-4" />
                {t("financeExpenses.categories.createAction")}
              </Button>
            )}
          </div>
        </Card>

        {expenseAccounts.length === 0 && ws.legalEntityId && (
          <Alert>
            <AlertDescription>{t("financeExpenses.categories.noExpenseAccounts")}</AlertDescription>
          </Alert>
        )}

        <Card className="border-nx-line bg-nx-surface p-4">
          {listQuery.isLoading ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.loading")}</p>
          ) : listQuery.isError ? (
            <p className="text-sm text-destructive">{t("financeExpenses.error")}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-nx-ink-3">{t("financeExpenses.noData")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-start text-sm">
                <thead>
                  <tr className="border-b border-nx-line text-xs text-nx-ink-3">
                    <th className="py-2 text-start font-medium">{t("financeExpenses.categories.code")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.category")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.categories.parentCategory")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.categories.defaultAccount")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.categories.status")}</th>
                    {canManage && <th className="py-2 text-end font-medium">{t("finance.receivables.columns.actions")}</th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((cat) => (
                    <tr key={cat.id} className="border-b border-nx-line/60 last:border-b-0">
                      <td className="py-2.5">
                        <bdi dir="ltr" className="font-mono text-xs text-nx-ink">{cat.code}</bdi>
                      </td>
                      <td className="py-2.5">
                        <p className="font-medium text-nx-ink">
                          {language === "ar" ? cat.nameAr : cat.nameEn}
                        </p>
                        {cat.description && (
                          <p className="text-xs text-nx-ink-3">{cat.description}</p>
                        )}
                      </td>
                      <td className="py-2.5 text-nx-ink-2">
                        {cat.parentCategoryId
                          ? (language === "ar" ? cat.parentCategoryNameAr : cat.parentCategoryNameEn) || "-"
                          : t("financeExpenses.none")}
                      </td>
                      <td className="py-2.5 text-nx-ink-2">
                        <bdi dir="ltr" className="font-mono text-xs">{cat.defaultAccountCode}</bdi>{" "}
                        · {language === "ar" ? cat.defaultAccountNameAr : cat.defaultAccountNameEn}
                      </td>
                      <td className="py-2.5">
                        <Badge variant={cat.isActive ? "default" : "secondary"}>
                          {cat.isActive
                            ? t("financeExpenses.categories.active")
                            : t("financeExpenses.categories.inactive")}
                        </Badge>
                      </td>
                      {canManage && (
                        <td className="py-2.5 text-end">
                          <span className="sr-only">{t("financeExpenses.categories.editAction")}</span>
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                              <Edit2 className="me-1 size-3.5" />
                              {t("financeExpenses.categories.editAction")}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={toggleCategoryStatus.isPending}
                              onClick={() => handleToggle(cat)}
                            >
                              {cat.isActive
                                ? t("financeExpenses.categories.deactivate")
                                : t("financeExpenses.categories.activate")}
                            </Button>
                          </div>
                        </td>
                      )}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("financeExpenses.categories.editAction")
                : t("financeExpenses.categories.createAction")}
            </DialogTitle>
            <DialogDescription>{t("financeExpenses.categories.subtitle")}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cat-code">{t("financeExpenses.categories.code")} *</Label>
              <Input
                id="cat-code"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={40}
                required
                className="border-nx-line bg-nx-surface font-mono text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name-en">{t("financeExpenses.categories.nameEn")} *</Label>
                <Input
                  id="cat-name-en"
                  dir="ltr"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  maxLength={200}
                  required
                  className="border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-name-ar">{t("financeExpenses.categories.nameAr")} *</Label>
                <Input
                  id="cat-name-ar"
                  dir="rtl"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  maxLength={200}
                  required
                  className="border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-account">{t("financeExpenses.categories.defaultAccount")} *</Label>
              <Select value={defaultExpenseAccountId} onValueChange={setDefaultExpenseAccountId}>
                <SelectTrigger id="cat-account" className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("financeExpenses.categories.defaultAccount")} />
                </SelectTrigger>
                <SelectContent>
                  {expenseAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.code} · {language === "ar" ? acc.nameAr : acc.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-parent">{t("financeExpenses.categories.parentCategory")}</Label>
              <Select
                value={parentCategoryId || "__none__"}
                onValueChange={(v) => setParentCategoryId(v === "__none__" ? "" : v)}
              >
                <SelectTrigger id="cat-parent" className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t("financeExpenses.none")}</SelectItem>
                  {ws.categories
                    .filter((c) => c.id !== editing?.id && c.isActive)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} · {language === "ar" ? c.nameAr : c.nameEn}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">{t("financeExpenses.categories.description")}</Label>
              <Textarea
                id="cat-desc"
                dir="auto"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                className="border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("finance.common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={createCategory.isPending || updateCategory.isPending}
              >
                {t("finance.common.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </ExpenseWorkspaceFrame>
  );
}
