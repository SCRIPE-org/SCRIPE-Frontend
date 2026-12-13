"use client";

import { useState } from "react";
import { CalendarRange } from "lucide-react";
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
import { ACCOUNTING_PERIOD_STATUS, type AccountingPeriod, type AccountingPeriodStatus } from "../../domain/entities/AccountingPeriod";
import { AccountingPeriodForm } from "../components/AccountingPeriodForm";
import { useAccountingPeriodsViewModel } from "../viewmodels/useAccountingPeriodsViewModel";

/** Legal-entity scoped accounting periods view with close, reopen, and permanent lock actions. */
export function AccountingPeriodsView() {
  const tenant = useActiveTenantIdSafe();
  return <AccountingPeriodsScope key={tenant ?? "no-tenant"} />;
}

function AccountingPeriodsScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.periods");
  const { t, language, direction } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const model = useAccountingPeriodsViewModel();
  const [editing, setEditing] = useState<AccountingPeriod | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const items = model.periods.data?.items ?? [];
  const totalCount = model.periods.data?.totalCount ?? 0;
  const displayName = (item: AccountingPeriod) => (language === "ar" ? item.nameAr : item.nameEn);
  const statusLabel = (status: AccountingPeriodStatus) =>
    status === ACCOUNTING_PERIOD_STATUS.Open
      ? t("financePeriods.statusOpen")
      : status === ACCOUNTING_PERIOD_STATUS.Closed
        ? t("financePeriods.statusClosed")
        : t("financePeriods.statusLocked");

  if (!model.canView) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financePeriods.permission")}</AlertDescription></Alert></div>;
  }
  if (!model.canViewLegalEntities) {
    return <div dir={direction} className="space-y-4"><FinanceNav /><Alert><AlertDescription>{t("financePeriods.legalPermission")}</AlertDescription></Alert></div>;
  }

  const runLifecycle = async (action: () => Promise<unknown>, okKey: string) => {
    try {
      await action();
      success(t(okKey));
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : t("financePeriods.actionError"));
    }
  };

  const vm = {
    items,
    loading: model.periods.isLoading,
    error: model.periods.isError ? t("financePeriods.error") : null,
    pagination: { page: model.page, pageSize: 20, itemsCount: totalCount, pagesCount: Math.ceil(totalCount / 20) },
    searchValue: model.search,
    handleSearchChange: model.changeSearch,
    changePage: model.changePage,
    selectedItems: selected,
    setSelectedItems: setSelected,
    refreshItems: model.periods.refetch,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
  };

  const config: CrudConfig<AccountingPeriod> = {
    titleKey: "financePeriods.title",
    subtitleKey: "financePeriods.subtitle",
    resource: "finance.periods",
    integratedToolbar: true,
    stickyActions: true,
    viewModes: ["Table", "CardGrid", "SplitPane"],
    hideAddButton: !model.canCreate,
    onCreateClick: () => { setEditing(undefined); setFormOpen(true); },
    columns: [
      { key: "code", label: t("financePeriods.code"), priority: "core", render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.code}</bdi> },
      { key: "nameEn", label: t("financePeriods.name"), priority: "core", render: (_v, item) => displayName(item) },
      { key: "fiscalYear", label: t("financePeriods.fiscalYear"), render: (_v, item) => <bdi dir="ltr" className="tabular-nums">{item.fiscalYear} / {item.periodNumber}</bdi> },
      { key: "startDate", label: t("financePeriods.startDate"), render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.startDate}</bdi> },
      { key: "endDate", label: t("financePeriods.endDate"), render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.endDate}</bdi> },
      { key: "status", label: t("financePeriods.status"), render: (_v, item) => statusLabel(item.status) },
    ],
    getActions: () => [
      ...(model.canUpdate
        ? [{ label: t("financePeriods.edit"), show: (item: AccountingPeriod) => item.status === ACCOUNTING_PERIOD_STATUS.Open, onClick: (item: AccountingPeriod) => { setEditing(item); setFormOpen(true); } }]
        : []),
      ...(model.canClose
        ? [{ label: t("financePeriods.close"), show: (item: AccountingPeriod) => item.status === ACCOUNTING_PERIOD_STATUS.Open, onClick: (item: AccountingPeriod) => runLifecycle(() => model.close.mutateAsync({ id: item.id, rowVersion: item.rowVersion }), "financePeriods.closedSuccess") }]
        : []),
      ...(model.canReopen
        ? [{ label: t("financePeriods.reopen"), show: (item: AccountingPeriod) => item.status === ACCOUNTING_PERIOD_STATUS.Closed, onClick: (item: AccountingPeriod) => runLifecycle(() => model.reopen.mutateAsync({ id: item.id, rowVersion: item.rowVersion }), "financePeriods.reopenedSuccess") }]
        : []),
      ...(model.canLock
        ? [{ label: t("financePeriods.lock"), show: (item: AccountingPeriod) => item.status !== ACCOUNTING_PERIOD_STATUS.Locked, onClick: (item: AccountingPeriod) => runLifecycle(() => model.lock.mutateAsync({ id: item.id, rowVersion: item.rowVersion }), "financePeriods.lockedSuccess") }]
        : []),
    ],
    renderDetailDrawer: (item) => (
      <div className="space-y-2 text-nx-ink">
        <p><bdi dir="ltr" className="font-mono">{item.code}</bdi> · {item.nameEn}</p>
        <p dir="rtl">{item.nameAr}</p>
        <p><bdi dir="ltr" className="tabular-nums">{item.fiscalYear} / #{item.periodNumber}</bdi></p>
        <p><bdi dir="ltr" className="font-mono">{item.startDate} → {item.endDate}</bdi></p>
        <p>{statusLabel(item.status)}</p>
      </div>
    ),
    detailDrawerTitle: () => t("financePeriods.details"),
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input className="w-full sm:w-56" aria-label={t("financePeriods.legalSearch")} placeholder={t("financePeriods.legalSearch")} value={model.entitySearch} onChange={(e) => model.changeEntitySearch(e.target.value)} />
        <Select value={model.legalEntityId} onValueChange={(id) => { model.selectLegalEntity(id); setSelected([]); setFormOpen(false); setEditing(undefined); }}>
          <SelectTrigger className="w-full sm:w-64" aria-label={t("financePeriods.legalEntity")}><SelectValue placeholder={t("financePeriods.chooseLegal")} /></SelectTrigger>
          <SelectContent>{model.legalEntities.data?.items.map((entity) => <SelectItem key={entity.id} value={entity.id}>{entity.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={model.entityPage <= 1} onClick={() => model.changeEntityPage(model.entityPage - 1)}>{t("financePeriods.previous")}</Button>
          <Button variant="outline" disabled={model.entityPage * 50 >= (model.legalEntities.data?.totalCount ?? 0)} onClick={() => model.changeEntityPage(model.entityPage + 1)}>{t("financePeriods.next")}</Button>
        </div>
      </div>

      {model.legalEntities.isError && <Alert variant="destructive"><AlertDescription>{t("financePeriods.error")}</AlertDescription></Alert>}
      {!model.legalEntities.isLoading && !model.legalEntities.isError && (model.legalEntities.data?.items.length ?? 0) === 0 && (
        <EmptyState icon={CalendarRange} title={t("financePeriods.legalEntity")} description={t("financePeriods.noLegalEntities")} />
      )}
      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) > 0 && (
        <EmptyState icon={CalendarRange} title={t("financePeriods.chooseLegal")} description={t("financePeriods.chooseLegalHint")} />
      )}

      {model.legalEntityId && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Input className="w-full sm:w-36" type="number" aria-label={t("financePeriods.fiscalYear")} placeholder={t("financePeriods.allYears")} value={model.filters.fiscalYear ?? ""} onChange={(e) => model.changeFilters({ ...model.filters, fiscalYear: e.target.value ? Number(e.target.value) : undefined })} />
            <Select value={model.filters.status === undefined ? "all" : String(model.filters.status)} onValueChange={(value) => model.changeFilters({ ...model.filters, status: value === "all" ? undefined : (Number(value) as AccountingPeriodStatus) })}>
              <SelectTrigger className="w-full sm:w-44" aria-label={t("financePeriods.status")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("financePeriods.all")}</SelectItem>
                <SelectItem value="1">{t("financePeriods.statusOpen")}</SelectItem>
                <SelectItem value="2">{t("financePeriods.statusClosed")}</SelectItem>
                <SelectItem value="3">{t("financePeriods.statusLocked")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <GenericCrudView<AccountingPeriod> viewModel={vm} config={config} />
        </>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t(editing ? "financePeriods.edit" : "financePeriods.create")}</DialogTitle>
            <DialogDescription>{t("financePeriods.subtitle")}</DialogDescription>
          </DialogHeader>
          <AccountingPeriodForm
            key={editing?.id ?? "new-period"}
            legalEntityId={model.legalEntityId}
            period={editing}
            isLoading={model.create.isPending || model.update.isPending}
            onCancel={() => setFormOpen(false)}
            onSubmit={async (input) => {
              if (editing) await model.update.mutateAsync({ id: editing.id, input });
              else await model.create.mutateAsync(input);
              success(t("financePeriods.savedSuccess"));
              setFormOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
