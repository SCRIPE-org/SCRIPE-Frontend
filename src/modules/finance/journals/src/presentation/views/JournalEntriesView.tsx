"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { GenericCrudView, type CrudConfig } from "@core/crud/components/generic-crud-view";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { EmptyState } from "@core/ui/empty-state";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useI18n } from "@core/providers/i18n-provider";
import { FinanceNav } from "../../../../src/presentation/components/FinanceNav";
import { JOURNAL_ENTRY_STATUS, type JournalEntryStatus, type JournalEntrySummary } from "../../domain/entities/JournalEntry";
import { JournalEntryForm } from "../components/JournalEntryForm";
import { useJournalEntriesViewModel } from "../viewmodels/useJournalEntriesViewModel";

/** Legal-entity scoped double-entry journal entries management view. */
export function JournalEntriesView() {
  const tenant = useActiveTenantIdSafe();
  return <JournalEntriesScope key={tenant ?? "no-tenant"} />;
}

function JournalEntriesScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.journals");
  const { t, direction } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const model = useJournalEntriesViewModel(editingId);

  const items = model.journals.data?.items ?? [];
  const totalCount = model.journals.data?.totalCount ?? 0;
  const statusLabel = (s: JournalEntryStatus) =>
    s === JOURNAL_ENTRY_STATUS.Draft ? t("financeJournals.statusDraft")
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
      ...(model.canUpdate
        ? [{ label: t("financeJournals.edit"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft, onClick: (item: JournalEntrySummary) => { setEditingId(item.id); setFormOpen(true); } }]
        : []),
      ...(model.canDelete
        ? [{ label: t("financeJournals.delete"), show: (item: JournalEntrySummary) => item.status === JOURNAL_ENTRY_STATUS.Draft, onClick: handleDeleteDraft }]
        : []),
    ],
    renderDetailDrawer: (item) => (
      <div className="space-y-2 text-nx-ink">
        <p><bdi dir="ltr" className="font-mono">{item.entryNumber}</bdi> · <bdi dir="ltr">{item.entryDate}</bdi></p>
        <p>{item.description}</p>
        <p><bdi dir="ltr" className="tabular-nums">{item.totalDebit.toFixed(2)} / {item.totalCredit.toFixed(2)} {item.currencyCode}</bdi></p>
        <p>{statusLabel(item.status)}</p>
      </div>
    ),
    detailDrawerTitle: () => t("financeJournals.details"),
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input className="w-full sm:w-56" aria-label={t("financeJournals.legalSearch")} placeholder={t("financeJournals.legalSearch")} value={model.entitySearch} onChange={(e) => model.changeEntitySearch(e.target.value)} />
        <Select value={model.legalEntityId} onValueChange={(id) => { model.selectLegalEntity(id); setSelected([]); setFormOpen(false); setEditingId(null); }}>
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
    </div>
  );
}
