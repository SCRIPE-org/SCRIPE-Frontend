"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { FileSpreadsheet } from "lucide-react";
import { GenericCrudView, type CrudConfig } from "@core/crud/components/generic-crud-view";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { EmptyState } from "@core/ui/empty-state";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { ACCOUNTING_PERIOD_STATUS } from "../../../../periods/src/domain/entities/AccountingPeriod";
import { FinanceNav } from "../../../../src/presentation/components/FinanceNav";
import {
  JOURNAL_ENTRY_STATUS,
  type JournalEntryDetail,
  type JournalEntryStatus,
  type JournalEntrySummary,
  type OrganizationDimensionOption,
} from "../../domain/entities/JournalEntry";
import { JournalEntryForm } from "../components/JournalEntryForm";
import { useJournalEntriesViewModel } from "../viewmodels/useJournalEntriesViewModel";

/** Legal-entity scoped double-entry journal entries management and lifecycle view. */
export function JournalEntriesView() {
  const tenant = useActiveTenantIdSafe();
  return <JournalEntriesScope key={tenant ?? "no-tenant"} />;
}

function JournalDetailDrawerContent({
  summary,
  detail,
  isLoading,
  onInspect,
  statusLabel,
  branches,
  departments,
}: {
  summary: JournalEntrySummary;
  detail?: JournalEntryDetail;
  isLoading: boolean;
  onInspect: (id: string) => void;
  statusLabel: (status: JournalEntryStatus) => string;
  branches: OrganizationDimensionOption[];
  departments: OrganizationDimensionOption[];
}) {
  const { t, language } = useI18n();
  useEffect(() => {
    onInspect(summary.id);
  }, [summary.id, onInspect]);

  const active = detail?.id === summary.id ? detail : undefined;
  const resolveDim = (list: OrganizationDimensionOption[], id?: string | null) => {
    if (!id) return null;
    const match = list.find((x) => x.id === id);
    return match ? (language === "ar" ? match.nameAr : match.nameEn) || match.name || match.code || id : id;
  };

  return (
    <div className="space-y-4 text-sm text-nx-ink">
      <div className="space-y-1">
        <p className="font-semibold"><bdi dir="ltr" className="font-mono">{summary.entryNumber}</bdi> · <bdi dir="ltr">{summary.entryDate}</bdi></p>
        <p>{summary.description}</p>
        <p><Badge variant="secondary">{statusLabel(summary.status)}</Badge></p>
        <p><bdi dir="ltr" className="font-mono tabular-nums">{summary.totalDebit.toFixed(2)} / {summary.totalCredit.toFixed(2)} {summary.currencyCode}</bdi></p>
        {summary.reference && <p>{t("financeJournals.reference")}: <bdi dir="ltr" className="font-mono">{summary.reference}</bdi></p>}
        {(summary.sourceModule || summary.sourceReference) && (
          <p>{t("financeJournals.sourceModule")}: <bdi dir="ltr" className="font-mono">{summary.sourceModule ?? "-"}</bdi> · <bdi dir="ltr" className="font-mono">{summary.sourceReference ?? "-"}</bdi></p>
        )}
        {summary.approvedAt && <p>{t("financeJournals.approvedAt")}: <bdi dir="ltr" className="font-mono">{summary.approvedAt}</bdi></p>}
        {summary.postedAt && <p>{t("financeJournals.postedAt")}: <bdi dir="ltr" className="font-mono">{summary.postedAt}</bdi></p>}
        {summary.reversalReason && <p>{t("financeJournals.reversalReason")}: {summary.reversalReason}</p>}
      </div>

      {summary.status === JOURNAL_ENTRY_STATUS.Posted && (
        <Alert><AlertDescription>{t("financeJournals.immutableNotice")}</AlertDescription></Alert>
      )}

      {isLoading && !active && <p className="text-muted-foreground">{t("financeJournals.loadingDetails")}</p>}
      {active?.lines && (
        <div className="space-y-2 rounded-nx-control border border-nx-line p-3">
          <p className="font-medium">{t("financeJournals.lines")}</p>
          {active.lines.map((line) => {
            const branchLabel = resolveDim(branches, line.branchId);
            const deptLabel = resolveDim(departments, line.departmentId);
            return (
              <div key={line.id} className="space-y-1 border-t border-nx-line pt-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span><bdi dir="ltr" className="font-mono">{line.accountCode}</bdi> · {language === "ar" ? line.accountNameAr : line.accountNameEn}</span>
                  <span dir="ltr" className="font-mono tabular-nums">{line.debitAmount.toFixed(2)} / {line.creditAmount.toFixed(2)}</span>
                </div>
                {line.description && <p className="text-muted-foreground">{line.description}</p>}
                {(branchLabel || deptLabel) && (
                  <p className="text-muted-foreground">
                    {branchLabel ? `${t("financeJournals.branch")}: ${branchLabel}` : ""}
                    {branchLabel && deptLabel ? " · " : ""}
                    {deptLabel ? `${t("financeJournals.department")}: ${deptLabel}` : ""}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function JournalEntriesScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.journals");
  const { t, direction, language } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [reverseTarget, setReverseTarget] = useState<JournalEntrySummary | null>(null);
  const [reversalReason, setReversalReason] = useState("");
  const [reversalDate, setReversalDate] = useState("");
  const [reversalPeriodId, setReversalPeriodId] = useState("");
  const [reverseError, setReverseError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const model = useJournalEntriesViewModel(editingId ?? detailId);

  const items = model.journals.data?.items ?? [];
  const totalCount = model.journals.data?.totalCount ?? 0;
  const openPeriods = (model.periods.data?.items ?? []).filter((p) => p.status === ACCOUNTING_PERIOD_STATUS.Open);
  const handleInspect = useCallback((id: string) => setDetailId(id), []);

  const statusLabel = (s: JournalEntryStatus) =>
    s === JOURNAL_ENTRY_STATUS.Draft ? t("financeJournals.statusDraft")
      : s === JOURNAL_ENTRY_STATUS.Approved ? t("financeJournals.statusApproved")
        : s === JOURNAL_ENTRY_STATUS.Posted ? t("financeJournals.statusPosted")
          : t("financeJournals.statusReversed");

  if (!model.canView) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeJournals.permission")}</AlertDescription></Alert></div>;
  }
  if (!model.canViewLegalEntities) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financeJournals.legalPermission")}</AlertDescription></Alert></div>;
  }

  const handleDeleteDraft = async (item: JournalEntrySummary) => {
    try {
      await model.remove.mutateAsync(item.id);
      success(t("financeJournals.deletedSuccess"));
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : t("financeJournals.actionError"));
    }
  };

  const handleApprove = async (item: JournalEntrySummary) => {
    try {
      await model.approve.mutateAsync({ id: item.id, payload: { rowVersion: item.rowVersion } });
      success(t("financeJournals.approvedSuccess"));
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : t("financeJournals.actionError"));
    }
  };

  const handlePost = async (item: JournalEntrySummary) => {
    try {
      const idempotencyKey = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${item.id}-${item.rowVersion}-${Date.now()}`;
      await model.post.mutateAsync({ id: item.id, payload: { rowVersion: item.rowVersion, idempotencyKey } });
      success(t("financeJournals.postedSuccess"));
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : t("financeJournals.actionError"));
    }
  };

  const openReverseDialog = (item: JournalEntrySummary) => {
    setReverseTarget(item);
    setReversalReason("");
    setReversalDate(item.entryDate);
    setReversalPeriodId(item.accountingPeriodId);
    setReverseError(null);
  };

  const handleReverseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    if (!reversalReason.trim()) {
      setReverseError(t("financeJournals.reversalReasonRequired"));
      return;
    }
    setReverseError(null);
    try {
      await model.reverse.mutateAsync({
        id: reverseTarget.id,
        input: {
          reason: reversalReason.trim(),
          reversalPeriodId: reversalPeriodId || null,
          reversalDate: reversalDate ? reversalDate.trim().slice(0, 10) : null,
          rowVersion: reverseTarget.rowVersion,
        },
      });
      success(t("financeJournals.reversedSuccess"));
      setReverseTarget(null);
    } catch (err) {
      setReverseError(err instanceof Error && err.message ? err.message : t("financeJournals.actionError"));
    }
  };

  const vm = {
    items,
    loading: model.journals.isLoading,
    error: model.journals.isError ? t("financeJournals.error") : null,
    pagination: { page: model.page, pageSize: 20, itemsCount: totalCount, pagesCount: Math.ceil(totalCount / 20) },
    searchValue: model.search,
    handleSearchChange: model.changeSearch,
    changePage: model.changePage,
    selectedItems: selected,
    setSelectedItems: setSelected,
    refreshItems: model.journals.refetch,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
  };

  const config: CrudConfig<JournalEntrySummary> = {
    titleKey: "financeJournals.title",
    subtitleKey: "financeJournals.subtitle",
    resource: "finance.journals",
    integratedToolbar: true,
    stickyActions: true,
    viewModes: ["Table", "CardGrid", "SplitPane"],
    hideAddButton: !model.canCreate,
    onCreateClick: () => { setEditingId(null); setFormOpen(true); },
    columns: [
      { key: "entryNumber", label: t("financeJournals.entryNumber"), priority: "core", render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.entryNumber}</bdi> },
      { key: "entryDate", label: t("financeJournals.entryDate"), render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.entryDate}</bdi> },
      { key: "periodCode", label: t("financeJournals.period"), render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.periodCode}</bdi> },
      { key: "description", label: t("financeJournals.description"), priority: "core", render: (_v, item) => item.description },
      { key: "totalDebit", label: t("financeJournals.totalDebit"), render: (_v, item) => <bdi dir="ltr" className="font-mono tabular-nums">{item.totalDebit.toFixed(2)} {item.currencyCode}</bdi> },
      { key: "status", label: t("financeJournals.status"), render: (_v, item) => statusLabel(item.status) },
    ],
    getActions: () => [
      ...(model.canApprove
        ? [{ label: t("financeJournals.approve"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft, onClick: handleApprove }]
        : []),
      ...(model.canPost
        ? [{ label: t("financeJournals.post"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft || item.status === JOURNAL_ENTRY_STATUS.Approved, onClick: handlePost }]
        : []),
      ...(model.canReverse
        ? [{ label: t("financeJournals.reverse"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Posted && !item.reversedByEntryId, onClick: openReverseDialog }]
        : []),
      ...(model.canUpdate
        ? [{ label: t("financeJournals.edit"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft, onClick: (item: JournalEntrySummary) => { setEditingId(item.id); setFormOpen(true); } }]
        : []),
      ...(model.canDelete
        ? [{ label: t("financeJournals.delete"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft, onClick: handleDeleteDraft }]
        : []),
    ],
    renderDetailDrawer: (item) => (
      <JournalDetailDrawerContent
        summary={item}
        detail={model.detail.data}
        isLoading={model.detail.isLoading}
        onInspect={handleInspect}
        statusLabel={statusLabel}
        branches={model.branches.data?.items ?? []}
        departments={model.departments.data?.items ?? []}
      />
    ),
    detailDrawerTitle: () => t("financeJournals.details"),
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input className="w-full sm:w-56" aria-label={t("financeJournals.legalSearch")} placeholder={t("financeJournals.legalSearch")} value={model.entitySearch} onChange={(e) => model.changeEntitySearch(e.target.value)} />
        <Select value={model.legalEntityId} onValueChange={(id) => { model.selectLegalEntity(id); setSelected([]); setFormOpen(false); setEditingId(null); setDetailId(null); }}>
          <SelectTrigger className="w-full sm:w-64" aria-label={t("financeJournals.legalEntity")}><SelectValue placeholder={t("financeJournals.chooseLegal")} /></SelectTrigger>
          <SelectContent>{model.legalEntities.data?.items.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={model.entityPage <= 1} onClick={() => model.changeEntityPage(model.entityPage - 1)}>{t("financeJournals.previous")}</Button>
          <Button variant="outline" disabled={model.entityPage * 50 >= (model.legalEntities.data?.totalCount ?? 0)} onClick={() => model.changeEntityPage(model.entityPage + 1)}>{t("financeJournals.next")}</Button>
        </div>
      </div>

      {model.legalEntities.isError && <Alert variant="destructive"><AlertDescription>{t("financeJournals.error")}</AlertDescription></Alert>}
      {!model.legalEntities.isLoading && !model.legalEntities.isError && (model.legalEntities.data?.items.length ?? 0) === 0 && (
        <EmptyState icon={FileSpreadsheet} title={t("financeJournals.legalEntity")} description={t("financeJournals.noLegalEntities")} />
      )}
      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) > 0 && (
        <EmptyState icon={FileSpreadsheet} title={t("financeJournals.chooseLegal")} description={t("financeJournals.chooseLegalHint")} />
      )}

      {model.legalEntityId && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={model.filters.accountingPeriodId ?? "all"} onValueChange={(v) => model.changeFilters({ ...model.filters, accountingPeriodId: v === "all" ? undefined : v })}>
              <SelectTrigger className="w-full sm:w-48" aria-label={t("financeJournals.period")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("financeJournals.allPeriods")}</SelectItem>
                {model.periods.data?.items.map((p) => <SelectItem key={p.id} value={p.id}><bdi dir="ltr">{p.code}</bdi></SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={model.filters.status === undefined ? "all" : String(model.filters.status)} onValueChange={(v) => model.changeFilters({ ...model.filters, status: v === "all" ? undefined : (Number(v) as JournalEntryStatus) })}>
              <SelectTrigger className="w-full sm:w-44" aria-label={t("financeJournals.status")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("financeJournals.all")}</SelectItem>
                <SelectItem value="1">{t("financeJournals.statusDraft")}</SelectItem>
                <SelectItem value="4">{t("financeJournals.statusApproved")}</SelectItem>
                <SelectItem value="2">{t("financeJournals.statusPosted")}</SelectItem>
                <SelectItem value="3">{t("financeJournals.statusReversed")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <GenericCrudView<JournalEntrySummary> viewModel={vm} config={config} />
        </>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t(editingId ? "financeJournals.edit" : "financeJournals.create")}</DialogTitle>
            <DialogDescription>{t("financeJournals.subtitle")}</DialogDescription>
          </DialogHeader>
          {(!editingId || model.detail.data) && (
            <JournalEntryForm
              key={model.detail.data?.id ?? "new-journal"}
              legalEntityId={model.legalEntityId}
              entry={editingId ? model.detail.data : undefined}
              periods={model.periods.data?.items ?? []}
              accounts={model.postableAccounts.data?.items ?? []}
              branches={model.branches.data?.items ?? []}
              departments={model.departments.data?.items ?? []}
              isLoading={model.create.isPending || model.update.isPending}
              onCancel={() => setFormOpen(false)}
              onSubmit={async (input) => {
                if (editingId) await model.update.mutateAsync({ id: editingId, input });
                else await model.create.mutateAsync(input);
                success(t("financeJournals.savedSuccess"));
                setFormOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(reverseTarget)} onOpenChange={(open) => { if (!open) setReverseTarget(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("financeJournals.reverseDialogTitle")}</DialogTitle>
            <DialogDescription>{t("financeJournals.reverseDialogDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReverseSubmit} className="space-y-4">
            {reverseError && <Alert variant="destructive"><AlertDescription>{reverseError}</AlertDescription></Alert>}
            <div className="space-y-1">
              <Label htmlFor="je-rev-reason">{t("financeJournals.reversalReason")}</Label>
              <Input id="je-rev-reason" maxLength={500} required placeholder={t("financeJournals.reversalReasonPlaceholder")} value={reversalReason} onChange={(e) => setReversalReason(e.target.value)} />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="je-rev-period">{t("financeJournals.reversalPeriod")}</Label>
                <Select value={reversalPeriodId} onValueChange={setReversalPeriodId}>
                  <SelectTrigger id="je-rev-period" aria-label={t("financeJournals.reversalPeriod")}><SelectValue placeholder={t("financeJournals.choosePeriod")} /></SelectTrigger>
                  <SelectContent>{openPeriods.map((p) => <SelectItem key={p.id} value={p.id}><bdi dir="ltr">{p.code}</bdi> · {language === "ar" ? p.nameAr : p.nameEn}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="je-rev-date">{t("financeJournals.reversalDate")}</Label>
                <Input id="je-rev-date" type="date" dir="ltr" value={reversalDate} onChange={(e) => setReversalDate(e.target.value)} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReverseTarget(null)}>{t("financeJournals.cancel")}</Button>
              <Button type="submit" variant="destructive" disabled={model.reverse.isPending}>{t("financeJournals.confirmReverse")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
