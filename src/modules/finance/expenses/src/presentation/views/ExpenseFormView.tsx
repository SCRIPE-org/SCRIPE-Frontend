"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import {
  EXPENSE_PAYMENT_MODE,
  EXPENSE_STATUS,
  type ExpenseDetail,
  type ExpensePaymentMode,
} from "../../domain/entities/Expense";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import {
  useExpenseDetailQuery,
  useExpenseMutations,
  useExpenseWorkspaceState,
} from "../viewmodels/useExpensesViewModel";

interface LineDraft {
  key: string;
  categoryId: string;
  expenseAccountId: string;
  description: string;
  amount: string;
  branchId: string;
  departmentId: string;
}

function defaultDateString() {
  return new Date().toISOString().slice(0, 10);
}

export function ExpenseFormView({
  expenseId,
  initialLegalEntityId,
}: {
  expenseId?: string;
  initialLegalEntityId?: string;
}) {
  const isEdit = Boolean(expenseId);
  const { t } = useI18n();
  const detailQuery = useExpenseDetailQuery(expenseId ?? "");
  const effectiveInitialLegal = detailQuery.data?.legalEntityId ?? initialLegalEntityId;
  const ws = useExpenseWorkspaceState(effectiveInitialLegal);

  const isLocked = isEdit && detailQuery.data && detailQuery.data.status !== EXPENSE_STATUS.Draft;

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
      showLegalPicker={!isEdit}
    >
      {isEdit && detailQuery.isLoading ? (
        <Card className="border-nx-line bg-nx-surface p-6 text-sm text-nx-ink-3">
          {t("financeExpenses.loading")}
        </Card>
      ) : isEdit && !detailQuery.data ? (
        <Card className="border-nx-line bg-nx-surface p-6 text-sm text-destructive">
          {t("financeExpenses.error")}
        </Card>
      ) : isLocked ? (
        <Alert variant="destructive">
          <AlertDescription>{t("financeExpenses.form.draftLockedNotice")}</AlertDescription>
        </Alert>
      ) : (
        <ExpenseFormBody
          key={detailQuery.data?.id ?? "new"}
          isEdit={isEdit}
          expenseId={expenseId}
          initialDetail={detailQuery.data}
          ws={ws}
        />
      )}
    </ExpenseWorkspaceFrame>
  );
}

function ExpenseFormBody({
  isEdit,
  expenseId,
  initialDetail,
  ws,
}: {
  isEdit: boolean;
  expenseId?: string;
  initialDetail?: ExpenseDetail;
  ws: ReturnType<typeof useExpenseWorkspaceState>;
}) {
  const router = useRouter();
  const { t, language } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { createExpense, updateExpense, submitExpense, uploadAttachment } = useExpenseMutations();

  const [expenseDate, setExpenseDate] = useState(
    () => initialDetail?.expenseDate ?? defaultDateString(),
  );
  const [description, setDescription] = useState(() => initialDetail?.description ?? "");
  const [categoryId, setCategoryId] = useState(() => initialDetail?.categoryId ?? "");
  const [payeeName, setPayeeName] = useState(() => initialDetail?.payeeName ?? "");
  const [referenceNumber, setReferenceNumber] = useState(
    () => initialDetail?.referenceNumber ?? "",
  );
  const [currencyCode, setCurrencyCode] = useState(
    () => initialDetail?.currencyCode ?? "EGP",
  );
  const [taxAmount, setTaxAmount] = useState(() => String(initialDetail?.taxAmount ?? 0));
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>(
    () => initialDetail?.paymentMode ?? EXPENSE_PAYMENT_MODE.PaidImmediately,
  );
  const [settlementAccountId, setSettlementAccountId] = useState(
    () => initialDetail?.settlementAccountId ?? "",
  );
  const [taxAccountId, setTaxAccountId] = useState(() => initialDetail?.taxAccountId ?? "");
  const [branchId, setBranchId] = useState(() => initialDetail?.branchId ?? "");
  const [departmentId, setDepartmentId] = useState(() => initialDetail?.departmentId ?? "");
  const [lines, setLines] = useState<LineDraft[]>(() =>
    initialDetail
      ? initialDetail.lines.map((l, idx) => ({
          key: l.id || `line-${idx}`,
          categoryId: l.categoryId ?? "",
          expenseAccountId: l.expenseAccountId,
          description: l.description ?? "",
          amount: String(l.amount),
          branchId: l.branchId ?? "",
          departmentId: l.departmentId ?? "",
        }))
      : [
          {
            key: "line-1",
            categoryId: "",
            expenseAccountId: "",
            description: "",
            amount: "",
            branchId: "",
            departmentId: "",
          },
        ],
  );
  const [initialFile, setInitialFile] = useState<File | null>(null);
  const [savedDraftId, setSavedDraftId] = useState<string | null>(null);
  const [savedReceiptUploaded, setSavedReceiptUploaded] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCategories = ws.categories.filter((c) => c.isActive);
  const expenseAccounts = ws.accounts.filter((a) => a.accountType === 5);
  const settlementAccounts = ws.accounts.filter((a) =>
    paymentMode === EXPENSE_PAYMENT_MODE.PaidImmediately ? a.accountType === 1 : a.accountType === 2,
  );
  const taxAccounts = ws.accounts.filter((a) => a.accountType === 1 || a.accountType === 5);

  const subtotal = lines.reduce((sum, l) => sum + (Number(l.amount) || 0), 0);
  const parsedTax = Number(taxAmount) || 0;
  const total = subtotal + parsedTax;

  const handleHeaderCategoryChange = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    const cat = activeCategories.find((c) => c.id === nextCategoryId);
    if (cat) {
      setLines((prev) =>
        prev.map((line, i) =>
          i === 0 && !line.expenseAccountId
            ? { ...line, categoryId: cat.id, expenseAccountId: cat.defaultExpenseAccountId }
            : line,
        ),
      );
    }
  };

  const addLine = () => {
    const defaultCat = activeCategories.find((c) => c.id === categoryId);
    setLines((prev) => [
      ...prev,
      {
        key: `line-${Date.now()}-${prev.length + 1}`,
        categoryId: defaultCat?.id ?? "",
        expenseAccountId: defaultCat?.defaultExpenseAccountId ?? "",
        description: "",
        amount: "",
        branchId: "",
        departmentId: "",
      },
    ]);
  };

  const updateLine = (idx: number, patch: Partial<LineDraft>) => {
    setLines((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const updated = { ...item, ...patch };
        if (patch.categoryId !== undefined && patch.categoryId) {
          const cat = activeCategories.find((c) => c.id === patch.categoryId);
          if (cat && !patch.expenseAccountId) {
            updated.expenseAccountId = cat.defaultExpenseAccountId;
          }
        }
        return updated;
      }),
    );
  };

  const save = async (andSubmit: boolean) => {
    if (!ws.legalEntityId) {
      setFormError(t("financeExpenses.form.validation.legalRequired"));
      return;
    }
    if (!expenseDate) {
      setFormError(t("financeExpenses.form.validation.dateRequired"));
      return;
    }
    if (!description.trim() || description.trim().length > 500) {
      setFormError(t("financeExpenses.form.validation.descriptionRequired"));
      return;
    }
    if (!categoryId) {
      setFormError(t("financeExpenses.form.validation.categoryRequired"));
      return;
    }
    if (!/^[A-Za-z]{3}$/.test(currencyCode.trim())) {
      setFormError(t("financeExpenses.form.validation.currencyInvalid"));
      return;
    }
    if (parsedTax < 0 || (parsedTax > 0 && !taxAccountId)) {
      setFormError(t("financeExpenses.form.validation.taxAccountRequired"));
      return;
    }
    if (lines.length === 0 || lines.some((l) => !(Number(l.amount) > 0))) {
      setFormError(t("financeExpenses.form.validation.linesRequired"));
      return;
    }

    setFormError(null);
    const payload = {
      legalEntityId: ws.legalEntityId,
      expenseDate,
      description: description.trim(),
      categoryId,
      payeeName: payeeName.trim() || null,
      referenceNumber: referenceNumber.trim() || null,
      currencyCode: currencyCode.trim().toUpperCase(),
      taxAmount: parsedTax,
      paymentMode,
      settlementAccountId: settlementAccountId || null,
      taxAccountId: parsedTax > 0 ? taxAccountId || null : null,
      branchId: branchId || null,
      departmentId: departmentId || null,
      lines: lines.map((l) => ({
        categoryId: l.categoryId || null,
        expenseAccountId: l.expenseAccountId || null,
        description: l.description.trim() || null,
        amount: Number(l.amount),
        branchId: l.branchId || null,
        departmentId: l.departmentId || null,
      })),
      rowVersion: initialDetail?.rowVersion,
    };

    try {
      let targetId = expenseId ?? savedDraftId ?? "";
      if (isEdit && expenseId) {
        await updateExpense.mutateAsync({ id: expenseId, input: payload });
        success(t("financeExpenses.messages.updatedSuccess"));
      } else {
        if (!targetId) {
          targetId = await createExpense.mutateAsync(payload);
          setSavedDraftId(targetId);
        }
        if (initialFile && targetId && !savedReceiptUploaded) {
          await uploadAttachment.mutateAsync({ expenseId: targetId, file: initialFile });
          setSavedReceiptUploaded(true);
        }
        success(t("financeExpenses.messages.createdSuccess"));
      }

      if (andSubmit && targetId) {
        await submitExpense.mutateAsync({ id: targetId });
        success(t("financeExpenses.messages.submittedSuccess"));
      }

      router.push(`/finance/expenses/${encodeURIComponent(targetId)}`);
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void save(false);
  };

  const isBusy =
    createExpense.isPending ||
    updateExpense.isPending ||
    submitExpense.isPending ||
    uploadAttachment.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card className="border-nx-line bg-nx-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-nx-ink">
            {isEdit ? t("financeExpenses.form.editTitle") : t("financeExpenses.form.createTitle")}
          </h2>
          <Button variant="outline" size="sm" asChild>
            <Link href="/finance/expenses/directory">
              {t("financeExpenses.details.backToDirectory")}
            </Link>
          </Button>
        </div>

        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="exp-date">{t("financeExpenses.fields.expenseDate")} *</Label>
            <Input
              id="exp-date"
              type="date"
              dir="ltr"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              required
              className="border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-category">{t("financeExpenses.fields.category")} *</Label>
            <Select value={categoryId} onValueChange={handleHeaderCategoryChange}>
              <SelectTrigger id="exp-category" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("financeExpenses.fields.category")} />
              </SelectTrigger>
              <SelectContent>
                {activeCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} · {language === "ar" ? c.nameAr : c.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-currency">{t("financeExpenses.fields.currencyCode")} *</Label>
            <Input
              id="exp-currency"
              dir="ltr"
              maxLength={3}
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
              required
              className="border-nx-line bg-nx-surface font-mono text-nx-ink"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-ref">{t("financeExpenses.fields.referenceNumber")}</Label>
            <Input
              id="exp-ref"
              dir="ltr"
              maxLength={120}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="border-nx-line bg-nx-surface font-mono text-nx-ink"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="exp-payee">{t("financeExpenses.fields.payeeName")}</Label>
            <Input
              id="exp-payee"
              dir="auto"
              maxLength={200}
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              className="border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-branch">{t("financeExpenses.fields.branch")}</Label>
            <Select
              value={branchId || "__none__"}
              onValueChange={(v) => {
                setBranchId(v === "__none__" ? "" : v);
                setDepartmentId("");
              }}
            >
              <SelectTrigger id="exp-branch" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">{t("financeExpenses.none")}</SelectItem>
                {ws.branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name ?? b.code ?? b.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-dept">{t("financeExpenses.fields.department")}</Label>
            <Select
              value={departmentId || "__none__"}
              onValueChange={(v) => setDepartmentId(v === "__none__" ? "" : v)}
            >
              <SelectTrigger id="exp-dept" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">{t("financeExpenses.none")}</SelectItem>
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
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="exp-desc">{t("financeExpenses.fields.description")} *</Label>
          <Textarea
            id="exp-desc"
            dir="auto"
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="border-nx-line bg-nx-surface text-nx-ink"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="exp-mode">{t("financeExpenses.fields.paymentMode")} *</Label>
            <Select
              value={String(paymentMode)}
              onValueChange={(v) => {
                setPaymentMode(Number(v) as ExpensePaymentMode);
                setSettlementAccountId("");
              }}
            >
              <SelectTrigger id="exp-mode" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={String(EXPENSE_PAYMENT_MODE.PaidImmediately)}>
                  {t("financeExpenses.paymentModes.paidImmediately")}
                </SelectItem>
                <SelectItem value={String(EXPENSE_PAYMENT_MODE.DeferredPayable)}>
                  {t("financeExpenses.paymentModes.deferredPayable")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-settlement">{t("financeExpenses.fields.settlementAccount")}</Label>
            <Select
              value={settlementAccountId || "__none__"}
              onValueChange={(v) => setSettlementAccountId(v === "__none__" ? "" : v)}
            >
              <SelectTrigger id="exp-settlement" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">{t("financeExpenses.none")}</SelectItem>
                {settlementAccounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.code} · {language === "ar" ? acc.nameAr : acc.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-tax">{t("financeExpenses.fields.taxAmount")}</Label>
            <Input
              id="exp-tax"
              type="number"
              step="0.01"
              min="0"
              dir="ltr"
              value={taxAmount}
              onChange={(e) => setTaxAmount(e.target.value)}
              className="border-nx-line bg-nx-surface font-mono text-nx-ink"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exp-tax-acc">{t("financeExpenses.fields.taxAccount")}</Label>
            <Select
              value={taxAccountId || "__none__"}
              onValueChange={(v) => setTaxAccountId(v === "__none__" ? "" : v)}
            >
              <SelectTrigger id="exp-tax-acc" className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">{t("financeExpenses.none")}</SelectItem>
                {taxAccounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.code} · {language === "ar" ? acc.nameAr : acc.nameEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {!isEdit && (
          <div className="space-y-1.5">
            <Label htmlFor="exp-receipt">{t("financeExpenses.form.initialReceipt")}</Label>
            <Input
              id="exp-receipt"
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.txt"
              onChange={(e) => setInitialFile(e.target.files?.[0] ?? null)}
              className="border-nx-line bg-nx-surface text-nx-ink cursor-pointer"
            />
          </div>
        )}
      </Card>

      <Card className="border-nx-line bg-nx-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-nx-ink">
            {t("financeExpenses.form.linesTitle")}
          </h3>
          <Button type="button" variant="outline" size="sm" onClick={addLine}>
            <Plus className="me-1 size-3.5" />
            {t("financeExpenses.form.addLine")}
          </Button>
        </div>

        <div className="space-y-3">
          {lines.map((line, idx) => (
            <div
              key={line.key}
              className="grid grid-cols-1 gap-3 rounded-lg border border-nx-line p-3 sm:grid-cols-2 lg:grid-cols-12"
            >
              <div className="space-y-1 lg:col-span-3">
                <Label className="text-xs text-nx-ink-3">{t("financeExpenses.fields.category")}</Label>
                <Select
                  value={line.categoryId || "__header__"}
                  onValueChange={(v) =>
                    updateLine(idx, { categoryId: v === "__header__" ? "" : v })
                  }
                >
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__header__">{t("financeExpenses.none")}</SelectItem>
                    {activeCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} · {language === "ar" ? c.nameAr : c.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 lg:col-span-3">
                <Label className="text-xs text-nx-ink-3">
                  {t("financeExpenses.form.lineAccount")}
                </Label>
                <Select
                  value={line.expenseAccountId || "__default__"}
                  onValueChange={(v) =>
                    updateLine(idx, { expenseAccountId: v === "__default__" ? "" : v })
                  }
                >
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__default__">{t("financeExpenses.none")}</SelectItem>
                    {expenseAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.code} · {language === "ar" ? acc.nameAr : acc.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1 lg:col-span-3">
                <Label className="text-xs text-nx-ink-3">
                  {t("financeExpenses.form.lineDescription")}
                </Label>
                <Input
                  dir="auto"
                  value={line.description}
                  onChange={(e) => updateLine(idx, { description: e.target.value })}
                  className="border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div className="space-y-1 lg:col-span-2">
                <Label className="text-xs text-nx-ink-3">
                  {t("financeExpenses.form.lineAmount")} *
                </Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  dir="ltr"
                  required
                  value={line.amount}
                  onChange={(e) => updateLine(idx, { amount: e.target.value })}
                  className="border-nx-line bg-nx-surface font-mono text-nx-ink"
                />
              </div>

              <div className="flex items-end justify-end lg:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={lines.length <= 1}
                  onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={t("financeExpenses.form.removeLine")}
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-nx-line pt-4">
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-nx-ink-3">{t("financeExpenses.fields.subtotalAmount")}: </span>
              <bdi dir="ltr" className="font-mono font-semibold text-nx-ink">
                {subtotal.toFixed(2)} {currencyCode}
              </bdi>
            </div>
            <div>
              <span className="text-nx-ink-3">{t("financeExpenses.fields.totalAmount")}: </span>
              <bdi dir="ltr" className="font-mono font-bold text-nx-ink">
                {total.toFixed(2)} {currencyCode}
              </bdi>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" asChild>
              <Link href="/finance/expenses/directory">{t("financeExpenses.form.cancel")}</Link>
            </Button>
            <Button type="submit" disabled={isBusy}>
              {isEdit ? t("financeExpenses.form.updateDraft") : t("financeExpenses.form.saveDraft")}
            </Button>
            {!isEdit && (
              <Button type="button" variant="secondary" disabled={isBusy} onClick={() => void save(true)}>
                {t("financeExpenses.form.saveAndSubmit")}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </form>
  );
}
