"use client";

import { useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { AlertCircle, Plus, Building2, Eye, Award, Users, Briefcase } from "lucide-react";
import { cn } from "@core/common/utils";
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
import { CreateAccountDialog } from "../components/CreateAccountDialog";
import { AccountCardGridItem } from "../components/AccountCardGridItem";
import { AccountSplitDetail } from "../components/AccountSplitDetail";
import { useAccountsViewModel } from "../viewmodels/useAccountsViewModel";
import { useAccountsCrudColumns } from "../viewmodels/useAccountsCrudColumns";
import type { CrmAccount } from "../../domain/entities/AccountEntity";

/** CRM Accounts directory view providing tier filtering, quick search, multi-layout rendering, and account creation (<200 lines). */
export function AccountsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const canCreateAccount = usePermission(CRM_PERMISSIONS.ACCOUNTS_CREATE);
  const { scopeSummary } = useCrmAccessScope("account");
  const viewModel = useAccountsViewModel();
  const {
    state,
    search,
    tierFilter,
    scopeFilter,
    ownerUserIdFilter,
    ownerTeamIdFilter,
    isCreateOpen,
    isSubmitting,
    submitError,
    setIsCreateOpen,
    handleTierFilterChange,
    handleScopeFilterChange,
    handleOwnerUserIdFilterChange,
    handleOwnerTeamIdFilterChange,
    handleCreateAccount,
    refresh,
  } = viewModel;

  useEffect(() => {
    if (searchParams?.get("create") === "1" && canCreateAccount) setIsCreateOpen(true);
  }, [searchParams, canCreateAccount, setIsCreateOpen]);

  const handleTabChange = (tab: CrmTabId) => {
    const route = CRM_TAB_ROUTES[tab];
    if (route) router.push(route);
  };

  const baseColumns = useAccountsCrudColumns(language, t);
  const items = state.items;
  const totalCount = state.totalCount;
  const customFieldColumns = useHiddenCustomFieldColumns("crm.account", items);
  const columns = useMemo(
    () => [...baseColumns, ...customFieldColumns],
    [baseColumns, customFieldColumns],
  );

  const kpiCards = useMemo<StatGridItem[]>(
    () => [
      {
        label: t("crmAccounts.kpi.totalAccounts", { defaultValue: "Total accounts" }),
        value: totalCount || items.length,
        icon: Building2,
      },
      {
        label: t("crmAccounts.kpi.enterpriseTier", { defaultValue: "Enterprise & Platinum" }),
        value: items.filter(
          (a) => a.commercialTierCode === "Enterprise" || a.commercialTierCode === "Platinum",
        ).length,
        icon: Award,
      },
      {
        label: t("crmAccounts.kpi.linkedContacts", { defaultValue: "Linked contacts" }),
        value: items.reduce((s, a) => s + (a.linkedContactsCount || 0), 0),
        icon: Users,
      },
      {
        label: t("crmAccounts.kpi.activeDeals", { defaultValue: "Active deals" }),
        value: items.reduce((s, a) => s + (a.activeOpportunitiesCount || 0), 0),
        icon: Briefcase,
      },
    ],
    [items, totalCount, t],
  );

  const tiers = [
    { key: undefined, label: t("crmAccounts.filters.allTiers") },
    { key: "Enterprise", label: t("crmAccounts.tiers.Enterprise") },
    { key: "Platinum", label: t("crmAccounts.tiers.Platinum") },
    { key: "Gold", label: t("crmAccounts.tiers.Gold") },
    { key: "Silver", label: t("crmAccounts.tiers.Silver") },
    { key: "Standard", label: t("crmAccounts.tiers.Standard") },
  ];

  const crudConfig: CrudConfig<CrmAccount> = {
    titleKey: "crmAccounts.header.title",
    subtitleKey: "crmAccounts.header.subtitle",
    resource: "crm.accounts",
    tableId: "crm.accounts",
    dataExchange: { entityKey: "crm.account", hideToolbarActions: true },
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
    searchConfig: { enabled: true, placeholder: t("crmAccounts.searchPlaceholder") },
    viewSwitchPosition: "toolbar",
    viewModes: ["Table", "CardGrid", "SplitPane"],
    defaultView: "Table",
    getRowHref: (account) => `/crm/accounts/${encodeURIComponent(account.id)}`,
    permissions: {
      canView: CRM_PERMISSIONS.ACCOUNTS_READ,
      canCreate: CRM_PERMISSIONS.ACCOUNTS_CREATE,
      canUpdate: CRM_PERMISSIONS.ACCOUNTS_UPDATE,
      canDelete: false,
    },
    toolbarContent: (
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        dir={isRtl ? "rtl" : "ltr"}
      >
        {tiers.map((tier) => {
          const isSelected = tierFilter === tier.key;
          return (
            <Button
              key={tier.label}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleTierFilterChange(tier.key)}
              className={cn(
                "h-7 px-2.5 text-xs rounded-nx-md shrink-0 transition-colors",
                isSelected
                  ? "border-[color:color-mix(in_srgb,var(--nx-accent)_40%,transparent)] bg-nx-accent-wash text-nx-accent font-semibold"
                  : "border-nx-line bg-nx-surface text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink",
              )}
            >
              {tier.label}
            </Button>
          );
        })}
      </div>
    ),
    columns,
    customTableProps: { toolbarActiveFilterCount: tierFilter ? 1 : 0, onRefresh: refresh },
    getActions: (_vm, tFn): CrudAction<CrmAccount>[] => [
      {
        label: tFn("crmAccounts.actions.view360") || "View 360",
        icon: <Eye className="size-3.5" />,
        onClick: (a: CrmAccount) => router.push(`/crm/accounts/${encodeURIComponent(a.id)}`),
      },
    ],
    renderCardGridItem: (account: CrmAccount, actions: React.ReactNode) => (
      <AccountCardGridItem
        account={account}
        actions={actions}
        language={language}
        onViewDetail={(id) => router.push(`/crm/accounts/${encodeURIComponent(id)}`)}
        t={t}
      />
    ),
    renderSplitDetail: (account: CrmAccount, actions: React.ReactNode) => (
      <AccountSplitDetail account={account} actions={actions} language={language} t={t} />
    ),
  };

  return (
    <CrmShell activeTab="accounts" onTabChange={handleTabChange}>
      <div className="space-y-3.5">
        <CrmSectionHeader
          title={t("crmAccounts.header.title")}
          subtitle={t("crmAccounts.header.subtitle")}
          actions={
            <div className="flex flex-wrap items-center gap-1.5 max-w-full">
              <DataExchangeToolbarActions
                entityKey="crm.account"
                activeSearch={search}
                onImportComplete={refresh}
              />
              {canCreateAccount && (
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
                  <span className="hidden sm:inline">{t("crmAccounts.actions.create")}</span>
                </Button>
              )}
            </div>
          }
        />

        <CrmWorkspaceScopeBar
          scopeSummary={scopeSummary}
          scopeFilter={scopeFilter}
          onScopeFilterChange={handleScopeFilterChange}
          ownerUserId={ownerUserIdFilter}
          onOwnerUserIdChange={handleOwnerUserIdFilterChange}
          ownerTeamId={ownerTeamIdFilter}
          onOwnerTeamIdChange={handleOwnerTeamIdFilterChange}
        />

        {submitError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>{t("crmAccounts.actions.error")}</AlertTitle>
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        )}

        {state.stage === "failed" ? (
          <Alert
            variant="destructive"
            data-testid="accounts-load-error-alert"
            className="border-destructive/20 bg-destructive/10"
          >
            <AlertCircle className="size-4" />
            <AlertTitle>{t("crm.errors.loadFailed")}</AlertTitle>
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
          <GenericCrudView<CrmAccount>
            config={crudConfig}
            columns={columns}
            viewModel={viewModel}
            pagination={viewModel.pagination}
            emptyState={
              <EmptyState
                icon={Building2}
                title={t("crmAccounts.empty.title")}
                description={t("crmAccounts.empty.description")}
                action={
                  canCreateAccount ? (
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => setIsCreateOpen(true)}
                      className="h-8 px-3 text-xs font-semibold gap-1.5"
                    >
                      <Plus className="size-3.5" />
                      <span>{t("crmAccounts.actions.create")}</span>
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}

        <CreateAccountDialog
          open={isCreateOpen}
          isSubmitting={isSubmitting}
          error={submitError}
          onOpenChange={setIsCreateOpen}
          onSubmit={handleCreateAccount}
          onLookupOrganizations={viewModel.lookupCandidateOrganizations}
        />
      </div>
    </CrmShell>
  );
}
