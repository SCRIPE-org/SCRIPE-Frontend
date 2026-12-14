"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Download, ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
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
import { ACCOUNTING_PERIOD_STATUS } from "../../../../periods/src/domain/entities/AccountingPeriod";
import { EXPENSE_PAYMENT_MODE, EXPENSE_STATUS } from "../../domain/entities/Expense";
import { ExpensePaymentStatusBadge, ExpenseStatusBadge } from "../components/ExpenseStatusBadges";
import { ExpenseWorkspaceFrame } from "../components/ExpenseWorkspaceFrame";
import {
  useExpenseDetailQuery,
  useExpenseMutations,
  useExpenseWorkspaceState,
} from "../viewmodels/useExpensesViewModel";

type ActionDialogMode = "approve" | "reject" | "post" | "cancel" | null;

export function ExpenseDetailsView({ expenseId }: { expenseId: string }) {
  const { t, language } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const canUpdate = usePermission(FINANCE_PERMISSIONS.EXPENSES_UPDATE);
  const canSubmit = usePermission(FINANCE_PERMISSIONS.EXPENSES_SUBMIT);
  const canApprove = usePermission(FINANCE_PERMISSIONS.EXPENSES_APPROVE);
  const canReject = usePermission(FINANCE_PERMISSIONS.EXPENSES_REJECT);
  const canPost = usePermission(FINANCE_PERMISSIONS.EXPENSES_POST);
  const canCancel = usePermission(FINANCE_PERMISSIONS.EXPENSES_CANCEL);

  const detailQuery = useExpenseDetailQuery(expenseId);
  const detail = detailQuery.data;
  const ws = useExpenseWorkspaceState(detail?.legalEntityId);
  const {
    submitExpense,
    approveExpense,
    rejectExpense,
    postExpense,
    cancelExpense,
    uploadAttachment,
    deleteAttachment,
    downloadAttachment,
  } = useExpenseMutations();

  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [attTitle, setAttTitle] = useState("");
  const [attNotes, setAttNotes] = useState("");

  const [dialogMode, setDialogMode] = useState<ActionDialogMode>(null);
  const [notesOrReason, setNotesOrReason] = useState("");
  const [postPeriodId, setPostPeriodId] = useState("");
  const [postSettlementAccId, setPostSettlementAccId] = useState("");
  const [reversalDate, setReversalDate] = useState("");

  const openPeriods = ws.periods.filter((p) => p.status === ACCOUNTING_PERIOD_STATUS.Open);
  const settlementAccounts = ws.accounts.filter((a) =>
    detail?.paymentMode === EXPENSE_PAYMENT_MODE.PaidImmediately
      ? a.accountType === 1
      : a.accountType === 2,
  );

  const openDialog = (mode: ActionDialogMode) => {
    setDialogMode(mode);
    setNotesOrReason("");
    setPostPeriodId("");
    setPostSettlementAccId(detail?.settlementAccountId ?? "");
    setReversalDate(detail?.expenseDate ?? "");
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile || !detail) return;
    try {
      await uploadAttachment.mutateAsync({
        expenseId: detail.id,
        file: selectedFile,
        title: attTitle.trim() || undefined,
        notes: attNotes.trim() || undefined,
      });
      setSelectedFile(null);
      setAttTitle("");
      setAttNotes("");
      if (fileRef.current) fileRef.current.value = "";
      success(t("financeExpenses.messages.attachmentUploaded"));
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
  };

  const handleSubmitDraft = async () => {
    if (!detail) return;
    try {
      await submitExpense.mutateAsync({ id: detail.id, rowVersion: detail.rowVersion });
      success(t("financeExpenses.messages.submittedSuccess"));
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
  };

  const handleActionConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!detail || !dialogMode) return;
    try {
      if (dialogMode === "approve") {
        await approveExpense.mutateAsync({
          id: detail.id,
          notes: notesOrReason.trim() || undefined,
          rowVersion: detail.rowVersion,
        });
        success(t("financeExpenses.messages.approvedSuccess"));
      } else if (dialogMode === "reject") {
        if (!notesOrReason.trim()) return;
        await rejectExpense.mutateAsync({
          id: detail.id,
          reason: notesOrReason.trim(),
          rowVersion: detail.rowVersion,
        });
        success(t("financeExpenses.messages.rejectedSuccess"));
      } else if (dialogMode === "post") {
        await postExpense.mutateAsync({
          id: detail.id,
          accountingPeriodId: postPeriodId || null,
          settlementAccountId: postSettlementAccId || null,
          rowVersion: detail.rowVersion,
        });
        success(t("financeExpenses.messages.postedSuccess"));
      } else if (dialogMode === "cancel") {
        if (!notesOrReason.trim()) return;
        const wasPosted = detail.status === EXPENSE_STATUS.Posted;
        await cancelExpense.mutateAsync({
          id: detail.id,
          reason: notesOrReason.trim(),
          reversalPeriodId: wasPosted ? postPeriodId || null : null,
          reversalDate: wasPosted ? reversalDate || null : null,
          rowVersion: detail.rowVersion,
        });
        success(
          wasPosted
            ? t("financeExpenses.messages.reversedSuccess")
            : t("financeExpenses.messages.cancelledSuccess"),
        );
      }
      setDialogMode(null);
    } catch (err) {
      showError(err instanceof Error ? err.message : t("financeExpenses.messages.actionError"));
    }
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

  return (
    <ExpenseWorkspaceFrame
      canViewExpenses={ws.canViewExpenses}
      canViewLegal={ws.canViewLegal}
      legalEntities={ws.legalEntities}
      legalEntityId={ws.legalEntityId}
      onSelectLegalEntity={ws.setLegalEntityId}
      showLegalPicker={false}
    >
      {detailQuery.isLoading ? (
        <Card className="border-nx-line bg-nx-surface p-6 text-sm text-nx-ink-3">
          {t("financeExpenses.loading")}
        </Card>
      ) : detailQuery.isError || !detail ? (
        <Card className="border-nx-line bg-nx-surface p-6 text-sm text-destructive">
          {t("financeExpenses.error")}
        </Card>
      ) : (
        <div className="space-y-5">
          <Card className="border-nx-line bg-nx-surface p-5 space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-nx-ink">
                    <bdi dir="ltr" className="font-mono">{detail.expenseNumber}</bdi>
                  </h2>
                  <ExpenseStatusBadge status={detail.status} />
                  <ExpensePaymentStatusBadge status={detail.paymentStatus} />
                </div>
                <p className="text-sm text-nx-ink" dir="auto">{detail.description}</p>
                <p className="text-xs text-nx-ink-3">
                  <bdi dir="ltr" className="font-mono">{detail.expenseDate}</bdi> ·{" "}
                  {language === "ar" ? detail.categoryNameAr : detail.categoryNameEn}
                  {detail.payeeName ? ` · ${detail.payeeName}` : ""}
                  {detail.referenceNumber ? ` · #${detail.referenceNumber}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/finance/expenses/directory">
                    {t("financeExpenses.details.backToDirectory")}
                  </Link>
                </Button>
                {detail.status === EXPENSE_STATUS.Draft && canUpdate && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/finance/expenses/${encodeURIComponent(detail.id)}/edit`}>
                      {t("financeExpenses.details.editAction")}
                    </Link>
                  </Button>
                )}
                {detail.status === EXPENSE_STATUS.Draft && canSubmit && (
                  <Button size="sm" disabled={submitExpense.isPending} onClick={handleSubmitDraft}>
                    {t("financeExpenses.details.submitAction")}
                  </Button>
                )}
                {detail.status === EXPENSE_STATUS.Submitted && canApprove && (
                  <Button size="sm" onClick={() => openDialog("approve")}>
                    {t("financeExpenses.details.approveAction")}
                  </Button>
                )}
                {detail.status === EXPENSE_STATUS.Submitted && canReject && (
                  <Button variant="destructive" size="sm" onClick={() => openDialog("reject")}>
                    {t("financeExpenses.details.rejectAction")}
                  </Button>
                )}
                {detail.status === EXPENSE_STATUS.Approved && canPost && (
                  <Button size="sm" onClick={() => openDialog("post")}>
                    {t("financeExpenses.details.postAction")}
                  </Button>
                )}
                {detail.status !== EXPENSE_STATUS.Cancelled && canCancel && (
                  <Button variant="outline" size="sm" onClick={() => openDialog("cancel")}>
                    {detail.status === EXPENSE_STATUS.Posted
                      ? t("financeExpenses.details.reverseCancelAction")
                      : t("financeExpenses.details.cancelAction")}
                  </Button>
                )}
              </div>
            </div>

            {detail.status === EXPENSE_STATUS.Submitted && (
              <Alert>
                <AlertDescription>{t("financeExpenses.details.approvalBanner")}</AlertDescription>
              </Alert>
            )}

            {detail.status === EXPENSE_STATUS.Posted && (
              <Alert>
                <AlertDescription>{t("financeExpenses.details.postedBanner")}</AlertDescription>
              </Alert>
            )}

            {detail.rejectionReason && (
              <Alert variant="destructive">
                <AlertDescription>{detail.rejectionReason}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 border-t border-nx-line pt-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
              <div>
                <p className="text-xs text-nx-ink-3">{t("financeExpenses.fields.totalAmount")}</p>
                <p className="text-base font-bold text-nx-ink">
                  <bdi dir="ltr" className="font-mono tabular-nums">
                    {detail.totalAmount.toFixed(2)} {detail.currencyCode}
                  </bdi>
                </p>
                <p className="text-xs text-nx-ink-3">
                  {t("financeExpenses.fields.subtotalAmount")}:{" "}
                  <bdi dir="ltr" className="font-mono">{detail.subtotalAmount.toFixed(2)}</bdi> ·{" "}
                  {t("financeExpenses.fields.taxAmount")}:{" "}
                  <bdi dir="ltr" className="font-mono">{detail.taxAmount.toFixed(2)}</bdi>
                </p>
              </div>

              <div>
                <p className="text-xs text-nx-ink-3">{t("financeExpenses.fields.paymentMode")}</p>
                <p className="font-medium text-nx-ink">
                  {detail.paymentMode === EXPENSE_PAYMENT_MODE.PaidImmediately
                    ? t("financeExpenses.paymentModes.paidImmediately")
                    : t("financeExpenses.paymentModes.deferredPayable")}
                </p>
                {detail.settlementAccountCode && (
                  <p className="text-xs text-nx-ink-3">
                    <bdi dir="ltr" className="font-mono">{detail.settlementAccountCode}</bdi> ·{" "}
                    {language === "ar"
                      ? detail.settlementAccountNameAr
                      : detail.settlementAccountNameEn}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-nx-ink-3">{t("financeExpenses.fields.branch")}</p>
                <p className="font-medium text-nx-ink">{resolveBranch(detail.branchId)}</p>
                <p className="text-xs text-nx-ink-3">
                  {t("financeExpenses.fields.department")}: {resolveDept(detail.departmentId)}
                </p>
              </div>

              <div>
                <p className="text-xs text-nx-ink-3">{t("financeExpenses.fields.journalEntry")}</p>
                {detail.journalEntryNumber ? (
                  <div className="space-y-1">
                    <p className="font-mono font-semibold text-nx-ink">
                      <bdi dir="ltr">{detail.journalEntryNumber}</bdi>
                    </p>
                    <Button variant="link" size="sm" className="h-auto p-0 text-xs" asChild>
                      <Link href={`/finance/ledger?legalEntityId=${encodeURIComponent(detail.legalEntityId)}`}>
                        {t("financeExpenses.details.openJournalLedger")}
                        <ExternalLink className="ms-1 size-3" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <p className="text-nx-ink-3">{t("financeExpenses.none")}</p>
                )}
              </div>
            </div>
          </Card>

          <Card className="border-nx-line bg-nx-surface p-5 space-y-3">
            <h3 className="text-sm font-semibold text-nx-ink">{t("financeExpenses.form.linesTitle")}</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-start text-sm">
                <thead>
                  <tr className="border-b border-nx-line text-xs text-nx-ink-3">
                    <th className="py-2 text-start font-medium">#</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.category")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.form.lineAccount")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.form.lineDescription")}</th>
                    <th className="py-2 text-start font-medium">{t("financeExpenses.fields.branch")}</th>
                    <th className="py-2 text-end font-medium">{t("financeExpenses.form.lineAmount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.lines.map((l) => (
                    <tr key={l.id} className="border-b border-nx-line/60 last:border-b-0">
                      <td className="py-2 font-mono text-xs text-nx-ink-3">{l.lineNumber}</td>
                      <td className="py-2 text-nx-ink">
                        {(language === "ar" ? l.categoryNameAr : l.categoryNameEn) || t("financeExpenses.none")}
                      </td>
                      <td className="py-2 text-nx-ink-2">
                        <bdi dir="ltr" className="font-mono text-xs">{l.accountCode}</bdi> ·{" "}
                        {language === "ar" ? l.accountNameAr : l.accountNameEn}
                      </td>
                      <td className="py-2 text-nx-ink-2" dir="auto">{l.description ?? "-"}</td>
                      <td className="py-2 text-xs text-nx-ink-2">
                        {resolveBranch(l.branchId)} / {resolveDept(l.departmentId)}
                      </td>
                      <td className="py-2 text-end">
                        <bdi dir="ltr" className="font-mono tabular-nums font-medium text-nx-ink">
                          {l.amount.toFixed(2)} {detail.currencyCode}
                        </bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="border-nx-line bg-nx-surface p-5 space-y-4">
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("financeExpenses.details.attachmentsTitle")}
              </h3>

              {detail.status === EXPENSE_STATUS.Draft && canUpdate && (
                <form onSubmit={handleUpload} className="space-y-3 rounded-lg border border-nx-line p-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-nx-ink-2">
                      {t("financeExpenses.details.selectFile")}
                    </Label>
                    <Input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.txt"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        setSelectedFile(f);
                        if (f && !attTitle.trim()) {
                          setAttTitle(f.name.replace(/\.[^.]+$/, ""));
                        }
                      }}
                      className="border-nx-line bg-nx-surface text-nx-ink cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input
                      dir="auto"
                      value={attTitle}
                      onChange={(e) => setAttTitle(e.target.value)}
                      placeholder={t("financeExpenses.details.attachmentTitle")}
                      className="border-nx-line bg-nx-surface text-nx-ink"
                    />
                    <Input
                      dir="auto"
                      value={attNotes}
                      onChange={(e) => setAttNotes(e.target.value)}
                      placeholder={t("financeExpenses.details.attachmentNotes")}
                      className="border-nx-line bg-nx-surface text-nx-ink"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={!selectedFile || uploadAttachment.isPending}>
                    <Upload className="me-1.5 size-3.5" />
                    {t("financeExpenses.details.uploadReceipt")}
                  </Button>
                </form>
              )}

              {detail.attachments.length === 0 ? (
                <p className="text-sm text-nx-ink-3">{t("financeExpenses.details.noAttachments")}</p>
              ) : (
                <div className="space-y-2">
                  {detail.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-nx-line p-3 text-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="size-4 shrink-0 text-nx-ink-3" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-nx-ink" dir="auto">{att.title}</p>
                          <p className="truncate text-xs text-nx-ink-3">
                            <bdi dir="ltr">{att.fileName}</bdi> · {(att.fileSize / 1024).toFixed(1)} KB
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void downloadAttachment(detail.id, att.id, att.fileName)}
                        >
                          <Download className="me-1 size-3.5" />
                          {t("financeExpenses.details.downloadReceipt")}
                        </Button>
                        {detail.status === EXPENSE_STATUS.Draft && canUpdate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={deleteAttachment.isPending}
                            onClick={() =>
                              void deleteAttachment.mutateAsync({
                                expenseId: detail.id,
                                attachmentId: att.id,
                              })
                            }
                            aria-label={t("financeExpenses.details.deleteReceipt")}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-nx-line bg-nx-surface p-5 space-y-3">
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("financeExpenses.details.auditTrail")}
              </h3>
              <div className="space-y-2.5">
                {detail.history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-lg border border-nx-line/70 bg-nx-surface-subtle p-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-nx-ink">
                        {t(`financeExpenses.historyActions.${h.action}`, { defaultValue: h.action })}
                      </span>
                      <span dir="ltr" className="font-mono text-nx-ink-3">
                        {h.occurredAtUtc.slice(0, 19).replace("T", " ")} UTC
                      </span>
                    </div>
                    {h.actorDisplayName && (
                      <p className="text-nx-ink-3">
                        <bdi dir="ltr">{h.actorDisplayName}</bdi>
                      </p>
                    )}
                    {h.notes && <p className="text-nx-ink-2" dir="auto">{h.notes}</p>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      <Dialog open={dialogMode !== null} onOpenChange={(open) => !open && setDialogMode(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "approve"
                ? t("financeExpenses.details.approveAction")
                : dialogMode === "reject"
                  ? t("financeExpenses.details.rejectAction")
                  : dialogMode === "post"
                    ? t("financeExpenses.details.postAction")
                    : detail?.status === EXPENSE_STATUS.Posted
                      ? t("financeExpenses.details.reverseCancelAction")
                      : t("financeExpenses.details.cancelAction")}
            </DialogTitle>
            <DialogDescription>{detail?.expenseNumber}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleActionConfirm} className="space-y-4">
            {(dialogMode === "post" || (dialogMode === "cancel" && detail?.status === EXPENSE_STATUS.Posted)) && (
              <div className="space-y-1.5">
                <Label>{t("financeExpenses.details.periodLabel")}</Label>
                <Select
                  value={postPeriodId || "__auto__"}
                  onValueChange={(v) => setPostPeriodId(v === "__auto__" ? "" : v)}
                >
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("financeExpenses.details.choosePeriod")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__auto__">{t("financeExpenses.details.choosePeriod")}</SelectItem>
                    {openPeriods.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.code} · {language === "ar" ? p.nameAr : p.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {dialogMode === "post" && (
              <div className="space-y-1.5">
                <Label>{t("financeExpenses.fields.settlementAccount")} *</Label>
                <Select value={postSettlementAccId} onValueChange={setPostSettlementAccId}>
                  <SelectTrigger className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("financeExpenses.details.chooseSettlementAccount")} />
                  </SelectTrigger>
                  <SelectContent>
                    {settlementAccounts.map((acc) => (
                      <SelectItem key={acc.id} value={acc.id}>
                        {acc.code} · {language === "ar" ? acc.nameAr : acc.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {dialogMode === "cancel" && detail?.status === EXPENSE_STATUS.Posted && (
              <div className="space-y-1.5">
                <Label>{t("financeExpenses.details.reversalDateLabel")}</Label>
                <Input
                  type="date"
                  dir="ltr"
                  value={reversalDate}
                  onChange={(e) => setReversalDate(e.target.value)}
                  className="border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            )}

            {dialogMode !== "post" && (
              <div className="space-y-1.5">
                <Label>
                  {dialogMode === "approve"
                    ? t("financeExpenses.details.notesOptional")
                    : t("financeExpenses.details.reasonLabel")}
                </Label>
                <Textarea
                  dir="auto"
                  rows={3}
                  required={dialogMode === "reject" || dialogMode === "cancel"}
                  value={notesOrReason}
                  onChange={(e) => setNotesOrReason(e.target.value)}
                  className="border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogMode(null)}>
                {t("finance.common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={
                  approveExpense.isPending ||
                  rejectExpense.isPending ||
                  postExpense.isPending ||
                  cancelExpense.isPending
                }
              >
                {t("financeExpenses.details.confirm")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </ExpenseWorkspaceFrame>
  );
}
