"use client";

import { useState } from "react";
import { Landmark } from "lucide-react";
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
import type { AccountingAccount, AccountType } from "../../domain/entities/AccountingAccount";
import { AccountingAccountForm } from "../components/AccountingAccountForm";
import { useAccountingAccountsViewModel } from "../viewmodels/useAccountingAccountsViewModel";

/** Chart of accounts, scoped to an explicitly selected legal entity. */
export function AccountingAccountsView() {
  const tenant = useActiveTenantIdSafe();
  return <AccountingAccountsScope key={tenant ?? "no-tenant"} />;
}

function AccountingAccountsScope() {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.accounts");
  const { t, language, direction } = useI18n();
  const { success, error: showError } = useEnhancedToast();
  const [editing, setEditing] = useState<AccountingAccount | undefined>();
  const [defaultParentAccount, setDefaultParentAccount] = useState<AccountingAccount | undefined>();
  const model = useAccountingAccountsViewModel(editing?.parentAccountId);
  const [formOpen, setFormOpen] = useState(false);
  const [path, setPath] = useState<AccountingAccount[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const items = model.accounts.data?.items ?? [];
  const pagination = model.accounts.data;
  const displayName = (item: AccountingAccount) => (language === "ar" ? item.nameAr : item.nameEn);
  const nameType = (value: number) =>
    t(`financeAccounts.${["", "asset", "liability", "equity", "revenue", "expense"][value]}`);

  if (!model.canView) {
    return (
      <div dir={direction} className="space-y-4">
        <FinanceNav />
        <Alert><AlertDescription>{t("financeAccounts.permission")}</AlertDescription></Alert>
      </div>
    );
  }
  if (!model.canViewLegalEntities) {
    return (
      <div dir={direction} className="space-y-4">
        <FinanceNav />
        <Alert><AlertDescription>{t("financeAccounts.legalPermission")}</AlertDescription></Alert>
      </div>
    );
  }

  const handleToggleActive = async (item: AccountingAccount) => {
    try {
      const nextActive = !item.isActive;
      await model.update.mutateAsync({
        id: item.id,
        input: {
          code: item.code,
          nameEn: item.nameEn,
          nameAr: item.nameAr,
          legalEntityId: model.legalEntityId,
          parentAccountId: item.parentAccountId,
          accountType: item.accountType,
          normalBalance: item.normalBalance,
          isPostable: item.isPostable,
          isActive: nextActive,
          rowVersion: item.rowVersion,
        },
      });
      success(t(nextActive ? "financeAccounts.activatedSuccess" : "financeAccounts.deactivatedSuccess"));
    } catch (err) {
      showError(err instanceof Error && err.message ? err.message : t("financeAccounts.actionError"));
    }
  };

  const vm = {
    items,
    loading: model.accounts.isLoading,
    error: model.accounts.isError ? t("financeAccounts.error") : null,
    pagination: {
      page: model.page,
      pageSize: 20,
      itemsCount: pagination?.totalCount ?? 0,
      pagesCount: Math.ceil((pagination?.totalCount ?? 0) / 20),
    },
    searchValue: model.search,
    handleSearchChange: model.changeSearch,
    changePage: model.changePage,
    selectedItems: selected,
    setSelectedItems: setSelected,
    refreshItems: model.accounts.refetch,
    isCreateModalOpen: false,
    isEditModalOpen: false,
    viewModalOpen: false,
  };

  const config: CrudConfig<AccountingAccount> = {
    titleKey: "financeAccounts.title",
    subtitleKey: "financeAccounts.subtitle",
    resource: "finance.accounts",
    integratedToolbar: true,
    stickyActions: true,
    viewModes: ["Table", "CardGrid", "SplitPane"],
    hideAddButton: !model.canCreate,
    onCreateClick: () => {
      setEditing(undefined);
      setDefaultParentAccount(undefined);
      setFormOpen(true);
    },
    columns: [
      { key: "code", label: t("financeAccounts.code"), priority: "core", render: (_v, item) => <bdi dir="ltr" className="font-mono">{item.code}</bdi> },
      { key: "nameEn", label: t("financeAccounts.accountName"), priority: "core", render: (_v, item) => displayName(item) },
      { key: "accountType", label: t("financeAccounts.type"), render: (_v, item) => nameType(item.accountType) },
      { key: "normalBalance", label: t("financeAccounts.normalBalance"), render: (_v, item) => t(item.normalBalance === 1 ? "financeAccounts.debit" : "financeAccounts.credit") },
      { key: "isActive", label: t("financeAccounts.status"), render: (_v, item) => t(item.isActive ? "financeAccounts.active" : "financeAccounts.inactive") },
      { key: "isPostable", label: t("financeAccounts.postable"), render: (_v, item) => t(item.isPostable ? "financeAccounts.postableYes" : "financeAccounts.postableNo") },
    ],
    getActions: () => [
      {
        label: t("financeAccounts.children"),
        onClick: (item) => {
          setPath([...path, item]);
          model.changeFilters({ ...model.filters, rootsOnly: false, parentAccountId: item.id });
        },
      },
      ...(model.canCreate
        ? [{
            label: t("financeAccounts.addChild"),
            show: (item: AccountingAccount) => !item.isPostable && item.isActive,
            onClick: (item: AccountingAccount) => {
              setEditing(undefined);
              setDefaultParentAccount(item);
              setFormOpen(true);
            },
          }]
        : []),
      ...(model.canUpdate
        ? [
            {
              label: t("financeAccounts.edit"),
              onClick: (item: AccountingAccount) => {
                setEditing(item);
                setDefaultParentAccount(undefined);
                setFormOpen(true);
              },
            },
            {
              label: t("financeAccounts.deactivate"),
              show: (item: AccountingAccount) => item.isActive,
              onClick: handleToggleActive,
            },
            {
              label: t("financeAccounts.activate"),
              show: (item: AccountingAccount) => !item.isActive,
              onClick: handleToggleActive,
            },
          ]
        : []),
    ],
    renderDetailDrawer: (item) => (
      <div className="space-y-2 text-nx-ink">
        <p><bdi dir="ltr" className="font-mono">{item.code}</bdi> · {item.nameEn}</p>
        <p dir="rtl">{item.nameAr}</p>
        <p>{nameType(item.accountType)} · {t(item.normalBalance === 1 ? "financeAccounts.debit" : "financeAccounts.credit")}</p>
        <p>{t(item.isPostable ? "financeAccounts.postableYes" : "financeAccounts.postableNo")} · {t(item.isActive ? "financeAccounts.active" : "financeAccounts.inactive")}</p>
      </div>
    ),
    detailDrawerTitle: () => t("financeAccounts.details"),
  };

  return (
    <div dir={direction} className="space-y-4">
      <FinanceNav />
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <Input
          className="w-full sm:w-56"
          aria-label={t("financeAccounts.legalSearch")}
          placeholder={t("financeAccounts.legalSearch")}
          value={model.entitySearch}
          onChange={(event) => model.changeEntitySearch(event.target.value)}
        />
        <Select
          value={model.legalEntityId}
          onValueChange={(id) => {
            model.selectLegalEntity(id);
            setPath([]);
            setSelected([]);
            setFormOpen(false);
            setEditing(undefined);
            setDefaultParentAccount(undefined);
          }}
        >
          <SelectTrigger className="w-full sm:w-64" aria-label={t("financeAccounts.legalEntity")}>
            <SelectValue placeholder={t("financeAccounts.chooseLegal")} />
          </SelectTrigger>
          <SelectContent>
            {model.legalEntities.data?.items.map((entity) => (
              <SelectItem key={entity.id} value={entity.id}>{entity.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={model.entityPage <= 1} onClick={() => model.changeEntityPage(model.entityPage - 1)}>{t("financeAccounts.previous")}</Button>
          <Button variant="outline" disabled={model.entityPage * 50 >= (model.legalEntities.data?.totalCount ?? 0)} onClick={() => model.changeEntityPage(model.entityPage + 1)}>{t("financeAccounts.next")}</Button>
        </div>
      </div>

      {model.legalEntities.isError && <Alert variant="destructive"><AlertDescription>{t("financeAccounts.error")}</AlertDescription></Alert>}
      {!model.legalEntities.isLoading && !model.legalEntities.isError && (model.legalEntities.data?.items.length ?? 0) === 0 && (
        <EmptyState icon={Landmark} title={t("financeAccounts.legalEntity")} description={t("financeAccounts.noLegalEntities")} />
      )}
      {!model.legalEntityId && (model.legalEntities.data?.items.length ?? 0) > 0 && (
        <EmptyState icon={Landmark} title={t("financeAccounts.chooseLegal")} description={t("financeAccounts.chooseLegalHint")} />
      )}

      {model.legalEntityId && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={model.filters.rootsOnly ? "default" : "outline"} onClick={() => { setPath([]); model.changeFilters({ ...model.filters, rootsOnly: true, parentAccountId: undefined }); }}>{t("financeAccounts.root")}</Button>
            <Button variant={!model.filters.rootsOnly && !model.filters.parentAccountId ? "default" : "outline"} onClick={() => { setPath([]); model.changeFilters({ ...model.filters, rootsOnly: false, parentAccountId: undefined }); }}>{t("financeAccounts.allAccounts")}</Button>
            {path.map((item, index) => (
              <Button key={item.id} variant="ghost" onClick={() => { setPath(path.slice(0, index + 1)); model.changeFilters({ ...model.filters, rootsOnly: false, parentAccountId: item.id }); }}>
                <bdi dir="ltr">{item.code}</bdi> · {displayName(item)}
              </Button>
            ))}
            <Select value={model.filters.isActive === undefined ? "all" : String(model.filters.isActive)} onValueChange={(value) => model.changeFilters({ ...model.filters, isActive: value === "all" ? undefined : value === "true" })}>
              <SelectTrigger className="w-full sm:w-36" aria-label={t("financeAccounts.status")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("financeAccounts.all")}</SelectItem><SelectItem value="true">{t("financeAccounts.active")}</SelectItem><SelectItem value="false">{t("financeAccounts.inactive")}</SelectItem></SelectContent>
            </Select>
            <Select value={model.filters.accountType === undefined ? "all" : String(model.filters.accountType)} onValueChange={(value) => model.changeFilters({ ...model.filters, accountType: value === "all" ? undefined : (Number(value) as AccountType) })}>
              <SelectTrigger className="w-full sm:w-40" aria-label={t("financeAccounts.type")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("financeAccounts.all")}</SelectItem>{[1, 2, 3, 4, 5].map((value) => <SelectItem key={value} value={String(value)}>{nameType(value)}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={model.filters.isPostable === undefined ? "all" : String(model.filters.isPostable)} onValueChange={(value) => model.changeFilters({ ...model.filters, isPostable: value === "all" ? undefined : value === "true" })}>
              <SelectTrigger className="w-full sm:w-44" aria-label={t("financeAccounts.postable")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{t("financeAccounts.all")}</SelectItem><SelectItem value="true">{t("financeAccounts.postableYes")}</SelectItem><SelectItem value="false">{t("financeAccounts.postableNo")}</SelectItem></SelectContent>
            </Select>
          </div>
          <GenericCrudView<AccountingAccount> viewModel={vm} config={config} />
        </>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t(editing ? "financeAccounts.edit" : "financeAccounts.create")}</DialogTitle>
            <DialogDescription>{t("financeAccounts.subtitle")}</DialogDescription>
          </DialogHeader>
          <AccountingAccountForm
            key={editing?.id ?? defaultParentAccount?.id ?? "new-account"}
            legalEntityId={model.legalEntityId}
            account={editing}
            currentParent={model.selectedParent.data ? { value: editing?.parentAccountId ?? "", label: `${model.selectedParent.data.code} · ${displayName(model.selectedParent.data)}` } : undefined}
            defaultParent={defaultParentAccount ? { value: defaultParentAccount.id, label: `${defaultParentAccount.code} · ${displayName(defaultParentAccount)}` } : undefined}
            defaultAccountType={defaultParentAccount?.accountType}
            isLoading={model.create.isPending || model.update.isPending}
            onCancel={() => setFormOpen(false)}
            searchParents={async (term, accountType) =>
              (await model.searchParents(term, accountType))
                .filter((item) => item.id !== editing?.id)
                .map((item) => ({ value: item.id, label: `${item.code} · ${displayName(item)}` }))
            }
            onSubmit={async (input) => {
              if (editing) await model.update.mutateAsync({ id: editing.id, input });
              else await model.create.mutateAsync(input);
              success(t("financeAccounts.savedSuccess"));
              setFormOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
