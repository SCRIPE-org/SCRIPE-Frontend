"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { AlertCircle, Plus, Eye, Users, Building2, Mail, Phone } from "lucide-react";
import {
  CRM_PERMISSIONS,
  CrmShell,
  CrmSectionHeader,
  CrmWorkspaceScopeBar,
  useCrmAccessScope,
  CRM_TAB_ROUTES,
  useHiddenCustomFieldColumns,
} from "@modules/crm/shared";
import type { CrmTabId } from "@modules/crm/shared";
import {
  GenericCrudView,
  type CrudConfig,
  type CrudAction,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { CreateContactDialog } from "../components/CreateContactDialog";
import { ContactCardGridItem } from "../components/ContactCardGridItem";
import { ContactSplitDetail } from "../components/ContactSplitDetail";
import { ContactsToolbarContent } from "../components/ContactsToolbarContent";
import { useContactsViewModel } from "../viewmodels/useContactsViewModel";
import { useContactsCrudColumns } from "../viewmodels/useContactsCrudColumns";
import type { CrmContact } from "../../domain/entities/ContactEntity";

/** CRM Contacts directory view providing account-scoped filtering, quick search, multi-layout rendering, and contact creation (<200 lines). */
export function ContactsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryAccountId = searchParams?.get("accountId") ?? "";
  const shouldAutoOpenCreate = searchParams?.get("create") === "1";
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const canCreateContact = usePermission(CRM_PERMISSIONS.CONTACTS_CREATE);
  const { scopeSummary } = useCrmAccessScope("contact");
  const viewModel = useContactsViewModel();
  const {
    state,
    search,
    accountId,
    scopeFilter,
    ownerUserIdFilter,
    ownerTeamIdFilter,
    accountsList,
    isCreateOpen,
    isSubmitting,
    submitError,
    setIsCreateOpen,
    handleAccountFilterChange,
    handleScopeFilterChange,
    handleOwnerUserIdFilterChange,
    handleOwnerTeamIdFilterChange,
    handleCreateContact,
    refresh,
  } = viewModel;
  const [autoOpenedCreate, setAutoOpenedCreate] = useState(false);

  useEffect(() => {
    if (shouldAutoOpenCreate && canCreateContact && !autoOpenedCreate) {
      setAutoOpenedCreate(true);
      setIsCreateOpen(true);
    }
  }, [shouldAutoOpenCreate, canCreateContact, autoOpenedCreate, setIsCreateOpen]);

  const handleTabChange = (tab: CrmTabId) => {
    const route = CRM_TAB_ROUTES[tab];
    if (route) router.push(route);
  };

  const baseColumns = useContactsCrudColumns(language, t);
  const items = state.items;
  const totalCount = state.totalCount;
  const customFieldColumns = useHiddenCustomFieldColumns("crm.contact", items);
  const columns = useMemo(
    () => [...baseColumns, ...customFieldColumns],
    [baseColumns, customFieldColumns],
  );

  const kpiCards = useMemo<StatGridItem[]>(
    () => [
      {
        label: t("crmContacts.kpi.totalContacts", { defaultValue: "Total contacts" }),
        value: totalCount || items.length,
        icon: Users,
      },
      {
        label: t("crmContacts.kpi.linkedAccounts", { defaultValue: "Linked to account" }),
        value: items.filter((c) => Boolean(c.primaryAccountId)).length,
        icon: Building2,
      },
      {
        label: t("crmContacts.kpi.withEmail", { defaultValue: "With email" }),
        value: items.filter((c) => Boolean(c.email)).length,
        icon: Mail,
      },
      {
        label: t("crmContacts.kpi.withPhone", { defaultValue: "With phone" }),
        value: items.filter((c) => Boolean(c.phone)).length,
        icon: Phone,
      },
    ],
    [items, totalCount, t],
  );

  const crudConfig: CrudConfig<CrmContact> = {
    titleKey: "crmContacts.header.title",
    subtitleKey: "crmContacts.header.subtitle",
    resource: "crm.contacts",
    tableId: "crm.contacts",
    dataExchange: { entityKey: "crm.contact", hideToolbarActions: true },
    hidePageHeader: true,
    hideActionButtons: true,
    stickyActions: true,
    integratedToolbar: true,
    enableColumnResizing: true,
    enableDensityToggle: true,
    kpiCards,
    kpiStyle: "compact",
    kpiCollapsible: true,
    defaultSummaryCollapsed: true,
    searchConfig: { enabled: true, placeholder: t("crmContacts.searchPlaceholder") },
    viewSwitchPosition: "toolbar",
    viewModes: ["Table", "CardGrid", "SplitPane"],
    defaultView: "Table",
    getRowHref: (contact) => `/crm/contacts/${encodeURIComponent(contact.id)}`,
    permissions: {
      canView: CRM_PERMISSIONS.CONTACTS_READ,
      canCreate: CRM_PERMISSIONS.CONTACTS_CREATE,
      canUpdate: CRM_PERMISSIONS.CONTACTS_UPDATE,
      canDelete: false,
    },
    toolbarContent: (
      <ContactsToolbarContent
        t={t}
        isRtl={isRtl}
        accountId={accountId}
        onAccountFilterChange={handleAccountFilterChange}
        accountsList={accountsList}
      />
    ),
    columns,
    customTableProps: { toolbarActiveFilterCount: accountId ? 1 : 0, onRefresh: refresh },
    getActions: (_vm, tFn): CrudAction<CrmContact>[] => [
      {
        label: tFn("crmContacts.actions.viewContext") || "View Context",
        icon: <Eye className="size-3.5" />,
        onClick: (c: CrmContact) => router.push(`/crm/contacts/${encodeURIComponent(c.id)}`),
      },
    ],
    renderCardGridItem: (contact: CrmContact, actions: React.ReactNode) => (
      <ContactCardGridItem
        contact={contact}
        actions={actions}
        language={language}
        onViewDetail={(id) => router.push(`/crm/contacts/${encodeURIComponent(id)}`)}
        t={t}
      />
    ),
    renderSplitDetail: (contact: CrmContact, actions: React.ReactNode) => (
      <ContactSplitDetail
        contact={contact}
        actions={actions}
        language={language}
        onViewDetail={(id) => router.push(`/crm/contacts/${encodeURIComponent(id)}`)}
        onSelectAccount={(accId) => router.push(`/crm/accounts/${encodeURIComponent(accId)}`)}
        t={t}
      />
    ),
  };

  return (
    <CrmShell activeTab="contacts" onTabChange={handleTabChange}>
      <div className="space-y-3.5">
        <CrmSectionHeader
          title={t("crmContacts.header.title")}
          subtitle={t("crmContacts.header.subtitle")}
          actions={
            <div className="flex flex-wrap items-center gap-1.5 max-w-full">
              <DataExchangeToolbarActions
                entityKey="crm.contact"
                activeSearch={search}
                onImportComplete={refresh}
              />
              {canCreateContact && (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => setIsCreateOpen(true)}
                  className="h-8 px-3 text-xs font-semibold gap-1.5 shrink-0"
                >
                  <Plus className="size-3.5" />
                  <span className="sm:hidden">
                    {t("crm.actions.newShort", { defaultValue: "New" })}
                  </span>
                  <span className="hidden sm:inline">{t("crmContacts.actions.create")}</span>
                </Button>
              )}
            </div>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-testid="customer-dir-companies-tab"
              onClick={() => router.push("/crm/accounts")}
              className="h-7 px-3 rounded-md text-xs font-semibold text-nx-ink-2 hover:text-nx-ink"
            >
              {t("crmContacts.header.companiesTab")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              data-testid="customer-dir-people-tab"
              className="h-7 px-3 rounded-md text-xs font-bold bg-nx-surface text-nx-ink border border-nx-line-hi"
            >
              {t("crmContacts.header.peopleTab")}
            </Button>
          </div>
          <span className="text-xs text-nx-ink-3">{t("crmContacts.header.directoryHint")}</span>
        </div>

        <CrmWorkspaceScopeBar
          scopeSummary={scopeSummary}
          scopeFilter={scopeFilter}
          onScopeFilterChange={handleScopeFilterChange}
          ownerUserId={ownerUserIdFilter}
          onOwnerUserIdChange={handleOwnerUserIdFilterChange}
          ownerTeamId={ownerTeamIdFilter}
          onOwnerTeamIdChange={handleOwnerTeamIdFilterChange}
        />

        {state.stage === "failed" ? (
          <Alert
            variant="destructive"
            data-testid="contacts-load-error-alert"
            className="border-destructive/20 bg-destructive/10"
          >
            <AlertCircle className="size-4" />
            <AlertTitle>{t("crmContacts.actions.error")}</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span>{state.error}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void refresh()}
                className="h-7 text-xs shrink-0"
              >
                {t("crm.errors.retry")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <GenericCrudView<CrmContact>
            config={crudConfig}
            columns={columns}
            viewModel={viewModel}
            pagination={viewModel.pagination}
          />
        )}

        <CreateContactDialog
          open={isCreateOpen}
          isSubmitting={isSubmitting}
          error={submitError}
          onOpenChange={setIsCreateOpen}
          onSubmit={handleCreateContact}
          onLookupPeople={viewModel.lookupCandidatePeople}
          onLookupAccounts={viewModel.lookupAccounts}
          defaultAccountId={queryAccountId}
        />
      </div>
    </CrmShell>
  );
}
