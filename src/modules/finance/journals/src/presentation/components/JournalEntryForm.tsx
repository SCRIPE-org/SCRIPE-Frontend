"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { AccountingAccount } from "../../../../accounts/src/domain/entities/AccountingAccount";
import { ACCOUNTING_PERIOD_STATUS, type AccountingPeriod } from "../../../../periods/src/domain/entities/AccountingPeriod";
import type {
  JournalEntryDetail,
  JournalEntryInput,
  JournalEntryLineInput,
  OrganizationDimensionOption,
} from "../../domain/entities/JournalEntry";

interface LineDraft {
  accountingAccountId: string;
  description: string;
  debitAmount: string;
  creditAmount: string;
  branchId: string;
  departmentId: string;
}

interface Props {
  legalEntityId: string;
  entry?: JournalEntryDetail;
  periods: AccountingPeriod[];
  accounts: AccountingAccount[];
  branches?: OrganizationDimensionOption[];
  departments?: OrganizationDimensionOption[];
  onSubmit: (input: JournalEntryInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const emptyLine = (): LineDraft => ({
  accountingAccountId: "",
  description: "",
  debitAmount: "0",
  creditAmount: "0",
  branchId: "",
  departmentId: "",
});

/** Multi-line balanced double-entry journal draft editor with optional org dimensions. */
export function JournalEntryForm({
  legalEntityId,
  entry,
  periods,
  accounts,
  branches = [],
  departments = [],
  onSubmit,
  onCancel,
  isLoading,
}: Props) {
  const { t, language } = useI18n();
  const openPeriods = periods.filter((p) => p.status === ACCOUNTING_PERIOD_STATUS.Open);
  const initialPeriod = entry?.accountingPeriodId ?? openPeriods[0]?.id ?? "";
  const [periodId, setPeriodId] = useState(initialPeriod);
  const [entryNumber, setEntryNumber] = useState(entry?.entryNumber ?? "JE-001");
  const [entryDate, setEntryDate] = useState(entry?.entryDate ?? openPeriods[0]?.startDate ?? "");
  const [currencyCode, setCurrencyCode] = useState(entry?.currencyCode ?? "EGP");
  const [description, setDescription] = useState(entry?.description ?? "");
  const [reference, setReference] = useState(entry?.reference ?? "");
  const [sourceModule, setSourceModule] = useState(entry?.sourceModule ?? "");
  const [sourceReference, setSourceReference] = useState(entry?.sourceReference ?? "");
  const [lines, setLines] = useState<LineDraft[]>(
    entry?.lines?.length
      ? entry.lines.map((l) => ({
          accountingAccountId: l.accountingAccountId,
          description: l.description ?? "",
          debitAmount: String(l.debitAmount),
          creditAmount: String(l.creditAmount),
          branchId: l.branchId ?? "",
          departmentId: l.departmentId ?? "",
        }))
      : [emptyLine(), emptyLine()],
  );
  const [formError, setFormError] = useState<string | null>(null);

  const totalDebit = lines.reduce((sum, l) => sum + (Number(l.debitAmount) || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + (Number(l.creditAmount) || 0), 0);
  const isBalanced = totalDebit > 0 && Math.abs(totalDebit - totalCredit) < 0.0001;
  const labelFor = (item: OrganizationDimensionOption) =>
    (language === "ar" ? item.nameAr : item.nameEn) || item.name || item.code || item.id;

  const updateLine = (idx: number, patch: Partial<LineDraft>) =>
    setLines((prev) => prev.map((line, i) => (i === idx ? { ...line, ...patch } : line)));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const chosenPeriod = openPeriods.find((p) => p.id === periodId);
    if (!chosenPeriod) {
      setFormError(t("financeJournals.choosePeriod"));
      return;
    }
    const isoDate = entryDate.trim().slice(0, 10);
    if (!isoDate || isoDate < chosenPeriod.startDate || isoDate > chosenPeriod.endDate) {
      setFormError(t("financeJournals.dateOutsidePeriod"));
      return;
    }
    if (lines.length < 2) {
      setFormError(t("financeJournals.minLinesError"));
      return;
    }
    const parsedLines: JournalEntryLineInput[] = [];
    for (const l of lines) {
      if (!l.accountingAccountId) {
        setFormError(t("financeJournals.lineAccountError"));
        return;
      }
      const debit = Number(l.debitAmount) || 0;
      const credit = Number(l.creditAmount) || 0;
      if (debit < 0 || credit < 0 || (debit > 0) === (credit > 0)) {
        setFormError(t("financeJournals.lineAmountError"));
        return;
      }
      parsedLines.push({
        accountingAccountId: l.accountingAccountId,
        description: l.description.trim() || null,
        debitAmount: debit,
        creditAmount: credit,
        branchId: l.branchId || null,
        departmentId: l.departmentId || null,
      });
    }
    if (!isBalanced) {
      setFormError(t("financeJournals.balanceError"));
      return;
    }
    try {
      await onSubmit({
        legalEntityId,
        accountingPeriodId: periodId,
        entryNumber: entryNumber.trim(),
        entryDate: isoDate,
        description: description.trim(),
        currencyCode: currencyCode.trim().toUpperCase(),
        reference: reference.trim() || null,
        sourceModule: sourceModule.trim() || null,
        sourceReference: sourceReference.trim() || null,
        lines: parsedLines,
        rowVersion: entry?.rowVersion ?? 0,
      });
    } catch (err) {
      setFormError(err instanceof Error && err.message ? err.message : t("financeJournals.actionError"));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="je-number">{t("financeJournals.entryNumber")}</Label>
          <Input id="je-number" dir="ltr" maxLength={50} required value={entryNumber} onChange={(e) => setEntryNumber(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="je-period">{t("financeJournals.period")}</Label>
          <Select value={periodId} onValueChange={setPeriodId}>
            <SelectTrigger id="je-period" aria-label={t("financeJournals.period")}><SelectValue placeholder={t("financeJournals.choosePeriod")} /></SelectTrigger>
            <SelectContent>{openPeriods.map((p) => <SelectItem key={p.id} value={p.id}><bdi dir="ltr">{p.code}</bdi> · {language === "ar" ? p.nameAr : p.nameEn}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="je-date">{t("financeJournals.entryDate")}</Label>
          <Input id="je-date" type="date" dir="ltr" required value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="je-currency">{t("financeJournals.currencyCode")}</Label>
          <Input id="je-currency" dir="ltr" maxLength={3} required value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())} />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="je-desc">{t("financeJournals.description")}</Label>
          <Input id="je-desc" maxLength={500} required value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="je-ref">{t("financeJournals.reference")}</Label>
          <Input id="je-ref" dir="ltr" maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="je-src-mod">{t("financeJournals.sourceModule")}</Label>
            <Input id="je-src-mod" dir="ltr" maxLength={50} value={sourceModule} onChange={(e) => setSourceModule(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="je-src-ref">{t("financeJournals.sourceReference")}</Label>
            <Input id="je-src-ref" dir="ltr" maxLength={120} value={sourceReference} onChange={(e) => setSourceReference(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="space-y-2 rounded-nx-control border border-nx-line p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-nx-ink">{t("financeJournals.lines")}</span>
          <div className="flex items-center gap-2 text-xs">
            <Badge variant={isBalanced ? "default" : "destructive"}>{t(isBalanced ? "financeJournals.balanced" : "financeJournals.unbalanced")}</Badge>
            <span dir="ltr" className="font-mono tabular-nums">{totalDebit.toFixed(2)} / {totalCredit.toFixed(2)}</span>
          </div>
        </div>
        {lines.map((line, index) => (
          <div key={index} className="space-y-2 border-t border-nx-line pt-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <Select value={line.accountingAccountId} onValueChange={(v) => updateLine(index, { accountingAccountId: v })}>
                  <SelectTrigger aria-label={`${t("financeJournals.account")} ${index + 1}`}><SelectValue placeholder={t("financeJournals.chooseAccount")} /></SelectTrigger>
                  <SelectContent>{accounts.map((a) => <SelectItem key={a.id} value={a.id}><bdi dir="ltr">{a.code}</bdi> · {language === "ar" ? a.nameAr : a.nameEn}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <Input className="sm:col-span-3" aria-label={`${t("financeJournals.lineDescription")} ${index + 1}`} placeholder={t("financeJournals.lineDescription")} value={line.description} onChange={(e) => updateLine(index, { description: e.target.value })} />
              <Input className="sm:col-span-2" type="number" step="0.01" min="0" dir="ltr" aria-label={`${t("financeJournals.debit")} ${index + 1}`} value={line.debitAmount} onChange={(e) => updateLine(index, { debitAmount: e.target.value })} />
              <div className="flex items-center gap-1 sm:col-span-2">
                <Input type="number" step="0.01" min="0" dir="ltr" aria-label={`${t("financeJournals.credit")} ${index + 1}`} value={line.creditAmount} onChange={(e) => updateLine(index, { creditAmount: e.target.value })} />
                {lines.length > 2 && <Button type="button" size="icon" variant="ghost" aria-label={t("financeJournals.removeLine")} onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" /></Button>}
              </div>
            </div>
            {(branches.length > 0 || departments.length > 0) && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {branches.length > 0 && (
                  <Select value={line.branchId || "__none__"} onValueChange={(v) => updateLine(index, { branchId: v === "__none__" ? "" : v })}>
                    <SelectTrigger aria-label={`${t("financeJournals.branch")} ${index + 1}`}><SelectValue placeholder={t("financeJournals.branch")} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">{t("financeJournals.branch")}: {t("financeJournals.none")}</SelectItem>
                      {branches.map((b) => <SelectItem key={b.id} value={b.id}>{labelFor(b)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
                {departments.length > 0 && (
                  <Select value={line.departmentId || "__none__"} onValueChange={(v) => updateLine(index, { departmentId: v === "__none__" ? "" : v })}>
                    <SelectTrigger aria-label={`${t("financeJournals.department")} ${index + 1}`}><SelectValue placeholder={t("financeJournals.department")} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">{t("financeJournals.department")}: {t("financeJournals.none")}</SelectItem>
                      {departments.map((d) => <SelectItem key={d.id} value={d.id}>{labelFor(d)}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </div>
            )}
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setLines((prev) => [...prev, emptyLine()])}><Plus className="me-1 h-4 w-4" />{t("financeJournals.addLine")}</Button>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>{t("financeJournals.cancel")}</Button>
        <Button type="submit" disabled={isLoading}>{t("financeJournals.save")}</Button>
      </div>
    </form>
  );
}
