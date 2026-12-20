"use client";

import { useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import {
  CrmShell,
  CrmSectionHeader,
  CrmWorkspaceScopeBar,
  useCrmAccessScope,
  CRM_TAB_ROUTES,
  CRM_PERMISSIONS,
  useHiddenCustomFieldColumns,
} from "@modules/crm/shared";
import type { CrmTabId } from "@modules/crm/shared";
import {
  GenericCrudView,
  type CrudConfig,
  type CrudAction,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import {
  AlertCircle,
  Plus,
  Activity,
  CalendarClock,
  Eye,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { useActivitiesExecutionDeskViewModel } from "../viewmodels/useActivitiesExecutionDeskViewModel";
import { useActivitiesCrudColumns } from "../viewmodels/useActivitiesCrudColumns";
import { ActivitiesToolbar } from "../components/ActivitiesToolbar";
import { ActivitiesDeskHeaderActions } from "../components/ActivitiesDeskHeaderActions";
import { ActivityCardGridItem } from "../components/ActivityCardGridItem";
import { ActivitySplitDetail } from "../components/ActivitySplitDetail";
import { CreateActivityModal } from "../components/CreateActivityModal";
import { CreateFollowUpModal } from "../components/CreateFollowUpModal";
import { isActivityWorkItemDone } from "../utils/activitiesFilteringHelpers";
import type { CrmActivity } from "../../domain/entities/CrmActivityEntity";

/** CRM Activities Execution Desk view (<200 lines). */
export function ActivitiesExecutionDeskView() {
  const router = useRouter();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const canCreateActivity = usePermission(CRM_PERMISSIONS.ACTIVITIES_CREATE);
  const canFollowUp = usePermission(CRM_PERMISSIONS.ACTIVITIES_FOLLOWUP);
  const { scopeSummary } = useCrmAccessScope("activity");
  const viewModel = useActivitiesExecutionDeskViewModel(language);

  const {
    accounts,
    accountsMap,
    selectedAccountId,
    selectedAccountName,
    selectAccountId,
    search,
    activityKindFilter,
    dueFilter,
    scopeFilter,
    ownerUserIdFilter,
    ownerTeamIdFilter,
    handleScopeFilterChange,
    handleOwnerUserIdFilterChange,
    handleOwnerTeamIdFilterChange,
    handleDueFilterChange,
    contactFilterId,
    contactDisplayName,
    clearContactFilter,
    completedActivityIds,
    handleCompleteActivity,
    handleActivityKindFilterChange,
    isCreateOpen,
    setIsCreateOpen,
    selectedActivityForFollowUp,
    closeFollowUpModal,
    openFollowUpForActivity,
    openHeaderFollowUp,
    isSubmitting,
    submitError,
    handleCreateActivity,
    handleCreateFollowUp,
    refresh,
    items,
    activitiesState,
  } = viewModel;

  const handleTabChange = (tab: CrmTabId) => {
    const route = CRM_TAB_ROUTES[tab];
    if (route) router.push(route);
  };

  const CRM_ACTIVITY_ENTITY_TYPE_KEY = "crm.activity";
  const baseColumns = useActivitiesCrudColumns(language, t, accountsMap);
  const customFieldColumns = useHiddenCustomFieldColumns(CRM_ACTIVITY_ENTITY_TYPE_KEY, items);
  const columns = useMemo(
    () => [...baseColumns, ...customFieldColumns],
    [baseColumns, customFieldColumns],
  );

  const totalCount = activitiesState.totalCount;
  const kpiCards = useMemo<StatGridItem[]>(
    () => [
      {
        label: t("crmActivities.kpi.totalActivities", { defaultValue: "Total activities" }),
        value: totalCount || items.length,
        icon: Activity,
      },
      {
        label: t("crmActivities.kpi.openFollowUps", { defaultValue: "Open follow-ups" }),
        value: items.filter(
          (a) =>
            Boolean(a.workItemStatus) &&
            !isActivityWorkItemDone(a.workItemStatus) &&
            !completedActivityIds[a.activityId],
        ).length,
        icon: CalendarClock,
      },
      {
        label: t("crmActivities.kpi.completedTasks", { defaultValue: "Completed" }),
        value: items.filter(
          (a) =>
            isActivityWorkItemDone(a.workItemStatus) || Boolean(completedActivityIds[a.activityId]),
        ).length,
        icon: CheckCircle2,
      },
      {
        label: t("crmActivities.kpi.linkedAccounts", { defaultValue: "Accounts engaged" }),
        value: new Set(items.map((a) => a.accountId).filter(Boolean)).size,
        icon: Building2,
      },
    ],
    [items, totalCount, completedActivityIds, t],
  );

  const activeFilterCount =
    (selectedAccountId !== "all" ? 1 : 0) +
    (activityKindFilter !== "ALL" ? 1 : 0) +
    (dueFilter !== "all" ? 1 : 0) +
    (contactFilterId ? 1 : 0);

  const crudConfig: CrudConfig<CrmActivity> = {
    titleKey: "crmActivities.executionDesk.title",
    subtitleKey: "crmActivities.executionDesk.description",
    resource: "crm.activities",
    tableId: "crm.activities",
    dataExchange: { entityKey: "crm.activity", hideToolbarActions: true },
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
    searchConfig: {
      enabled: true,
      placeholder: t("crmActivities.executionDesk.searchPlaceholder"),
    },
    viewSwitchPosition: "toolbar",
    viewModes: ["Table", "CardGrid", "SplitPane"],
    defaultView: "Table",
    permissions: {
      canView: CRM_PERMISSIONS.ACTIVITIES_READ,
      canCreate: CRM_PERMISSIONS.ACTIVITIES_CREATE,
      canUpdate: false,
      canDelete: false,
    },
    toolbarContent: (
      <ActivitiesToolbar
        isRtl={isRtl}
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        onSelectAccountId={selectAccountId}
        activityKindFilter={activityKindFilter}
        onActivityKindFilterChange={handleActivityKindFilterChange}
        dueFilter={dueFilter}
        onDueFilterChange={handleDueFilterChange}
        contactFilterId={contactFilterId}
        contactDisplayName={contactDisplayName}
        onClearContactFilter={clearContactFilter}
        t={t}
      />
    ),
    columns,
    customTableProps: { toolbarActiveFilterCount: activeFilterCount },
    getActions: (_vm, tFn): CrudAction<CrmActivity>[] => [
      {
        label: tFn("crmActivities.actions.markDone"),
        icon: <CheckCircle2 className="size-3.5" />,
        show: (a: CrmActivity) =>
          canFollowUp &&
          Boolean(a.workItemStatus) &&
          !isActivityWorkItemDone(a.workItemStatus) &&
          !completedActivityIds[a.activityId],
        onClick: (a: CrmActivity) => void handleCompleteActivity(a),
      },
      {
        label: tFn("crmActivities.actions.reschedule"),
        icon: <CalendarClock className="size-3.5" />,
        show: (a: CrmActivity) => canFollowUp && Boolean(a.workItemStatus),
        onClick: (a: CrmActivity) => openFollowUpForActivity(a),
      },
      {
        label: tFn("crmActivities.actions.scheduleFollowUp"),
        icon: <CalendarClock className="size-3.5" />,
        show: (a: CrmActivity) => canFollowUp && !a.workItemStatus,
        onClick: (a: CrmActivity) => openFollowUpForActivity(a),
      },
      {
        label: tFn("crmActivities.actions.viewAccount360"),
        icon: <Eye className="size-3.5" />,
        show: (a: CrmActivity) => Boolean(a.accountId),
        onClick: (a: CrmActivity) =>
          router.push(`/crm/accounts/${encodeURIComponent(a.accountId ?? "")}`),
      },
    ],
    renderCardGridItem: (activity: CrmActivity, actions: React.ReactNode) => (
      <ActivityCardGridItem
        activity={activity}
        actions={actions}
        language={language}
        accountsMap={accountsMap}
        onSelectAccount={(accId) => router.push(`/crm/accounts/${encodeURIComponent(accId)}`)}
        onScheduleFollowUp={openFollowUpForActivity}
        t={t}
      />
    ),
    renderSplitDetail: (activity: CrmActivity, actions: React.ReactNode) => (
      <ActivitySplitDetail
        activity={activity}
        actions={actions}
        language={language}
        accountsMap={accountsMap}
        onSelectAccount={(accId) => router.push(`/crm/accounts/${encodeURIComponent(accId)}`)}
        onScheduleFollowUp={openFollowUpForActivity}
        t={t}
      />
    ),
  };

  return (
    <CrmShell activeTab="activities" onTabChange={handleTabChange}>
      <div className="space-y-3.5" dir={isRtl ? "rtl" : "ltr"}>
        <CrmSectionHeader
          title={t("crmActivities.executionDesk.title")}
          subtitle={t("crmActivities.executionDesk.description")}
          actions={
            <ActivitiesDeskHeaderActions
              t={t}
              search={search}
              onRefresh={refresh}
              canFollowUp={canFollowUp}
              onScheduleFollowUp={openHeaderFollowUp}
              canCreateActivity={canCreateActivity}
              onOpenCreate={() => setIsCreateOpen(true)}
            />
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

        {activitiesState.stage === "failed" ? (
          <Alert
            variant="destructive"
            data-testid="activities-load-error-alert"
            className="border-destructive/20 bg-destructive/10"
          >
            <AlertCircle className="size-4" />
            <AlertTitle>{t("crm.errors.loadFailed")}</AlertTitle>
            <AlertDescription className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span>{activitiesState.error}</span>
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
          <GenericCrudView<CrmActivity>
            config={crudConfig}
            columns={columns}
            viewModel={viewModel}
            pagination={viewModel.pagination}
            emptyState={
              <EmptyState
                icon={Activity}
                title={t("crmActivities.empty.title")}
                description={t("crmActivities.empty.description")}
                action={
                  canCreateActivity ? (
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      onClick={() => setIsCreateOpen(true)}
                      className="h-8 px-3 text-xs font-semibold gap-1.5"
                    >
                      <Plus className="size-3.5" />
                      <span>{t("crmActivities.actions.logActivity")}</span>
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        )}

        <CreateActivityModal
          isOpen={isCreateOpen}
          onOpenChange={setIsCreateOpen}
          onSubmit={handleCreateActivity}
          isSubmitting={isSubmitting}
          error={submitError}
          targetLabel={selectedAccountName}
          allowAccountSelect={selectedAccountId === "all"}
          initialAccountId={selectedAccountId !== "all" ? selectedAccountId : undefined}
        />
        <CreateFollowUpModal
          key={selectedActivityForFollowUp?.activityId ?? "closed"}
          activity={selectedActivityForFollowUp}
          onClose={closeFollowUpModal}
          onSubmit={handleCreateFollowUp}
          isSubmitting={isSubmitting}
          error={submitError}
        />
      </div>
    </CrmShell>
  );
}
