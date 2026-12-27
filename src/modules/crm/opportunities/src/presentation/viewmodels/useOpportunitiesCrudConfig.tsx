"use client";

import React, { useMemo, useCallback } from "react";
import type { AppRouterInstance } from "@core/routing/navigation";
import { EmptyState } from "@core/ui/empty-state";
import {
  ArrowRight,
  RotateCcw,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  UserCheck,
  Pencil,
  Download,
} from "lucide-react";
import {
  CRM_PERMISSIONS,
  STAGE_COLOR_PALETTE,
  resolveDefaultStageColor,
  useCrmCurrency,
  useHiddenCustomFieldColumns,
  type CrmStageColorToken,
  type CrmWorkflowStageCategory,
} from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/types";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";
import { KanbanStageValueSummary } from "../components/kanban/KanbanStageValueSummary";
import { OpportunitiesToolbarContent } from "../components/OpportunitiesToolbarContent";
import { OpportunityDetailDrawerBody } from "../components/OpportunityDetailDrawerBody";
import { OpportunitiesFiltersFields } from "../components/OpportunitiesFiltersFields";
import { evaluateDealStageTransition } from "../utils/opportunityTransitionHelpers";
import {
  buildOpportunitiesKpiItems,
  buildOpportunitiesStatusTabs,
  type OpportunityDrawerFilters,
} from "../utils/opportunityShowcaseHelpers";
import type {
  BulkAction,
  CrudConfig,
  CrudAction,
  CrudViewMode,
  DropEvaluationResult,
} from "@core/crud/components/generic-crud-view";
import {
  buildOpportunityColumns,
  renderOpportunityCardGridItem,
  renderOpportunitySplitDetail,
} from "../components/OpportunitiesTable";
import { KanbanCard } from "../components/kanban/KanbanCard";
import type { BoardSettingsConfig } from "../components/BoardSettingsDialog";
import type {
  CrmOpportunity,
  OpportunityStatus,
  PipelineStageConfig,
} from "../../domain/entities/OpportunityEntity";
import type { OpportunitiesState } from "./useOpportunitiesViewModel";

/** Parameters consumed by `useOpportunitiesCrudConfig`. */
export interface UseOpportunitiesCrudConfigParams {
  router: AppRouterInstance;
  t: (key: string, params?: Record<string, string | number>) => string;
  language: string;
  state: OpportunitiesState;
  search?: string;
  handleSearchChange?: (search: string) => void;
  activeDealWorkflowId: string;
  setActiveWorkflow: (entityType: "deal" | "lead", id: string) => void;
  dealWorkflows: CrmWorkflowDefinition[];
  stageFilter: string | undefined;
  handleStageFilterChange: (stage?: string) => void;
  stages: { key: string | undefined; label: string }[];
  statusFilter: OpportunityStatus | undefined;
  handleStatusFilterChange: (status?: OpportunityStatus) => void;
  statuses: { key: OpportunityStatus | undefined; label: string }[];
  defaultDealViewMode: string;
  pipelineStages?: PipelineStageConfig[];
  boardSettings: BoardSettingsConfig;
  handleOpportunityStageTransition: (
    opp: CrmOpportunity,
    targetStageKey: string,
    dropEval?: DropEvaluationResult,
  ) => Promise<boolean> | void;
  onOpenTransitionModal: (opp: CrmOpportunity, targetStageKey: string) => void;
  openAssignOwnerDialog: (opp: CrmOpportunity) => void;
  setIsCreateOpen: (open: boolean) => void;
  onAddItemToStage?: (stageKey: string) => void;
  activeFilterCount?: number;
  drawerFilters?: OpportunityDrawerFilters;
  availableSources?: string[];
  onDrawerFiltersChange?: (next: OpportunityDrawerFilters) => void;
  onOpenFilters?: () => void;
  onRefresh?: () => void;
  onBulkAssign?: (ids: string[]) => void;
  onBulkStage?: (ids: string[]) => void;
  onBulkExport?: (ids: string[]) => Promise<void>;
  crmRoles?: readonly CrmScopedRoleDefinition[];
}

/** Builds typed `GenericCrudView` configuration and Kanban bindings for CRM Opportunities. */
export function useOpportunitiesCrudConfig(params: UseOpportunitiesCrudConfigParams) {
  const {
    router,
    t,
    language,
    state,
    activeDealWorkflowId,
    setActiveWorkflow,
    dealWorkflows,
    stageFilter,
    handleStageFilterChange,
    stages,
    statusFilter,
    handleStatusFilterChange,
    statuses,
    defaultDealViewMode,
    pipelineStages,
    boardSettings,
    handleOpportunityStageTransition,
    onOpenTransitionModal,
    openAssignOwnerDialog,
    setIsCreateOpen,
    onAddItemToStage,
    activeFilterCount = 0,
    drawerFilters = {},
    availableSources = [],
    onDrawerFiltersChange,
    onOpenFilters,
    onRefresh,
    onBulkAssign,
    onBulkStage,
    onBulkExport,
    crmRoles,
  } = params;

  const isRtl = language === "ar";
  const { baseCurrency, convertAmount } = useCrmCurrency();
  const handleSelectOpportunity = useCallback(
    (opp: CrmOpportunity) => router.push(`/crm/opportunities/${encodeURIComponent(opp.id)}`),
    [router],
  );

  const sortedPipelineStages = useMemo(
    () => [...(pipelineStages ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [pipelineStages],
  );
  const baseColumns = useMemo(
    () => buildOpportunityColumns(t, language, handleSelectOpportunity, sortedPipelineStages),
    [t, language, handleSelectOpportunity, sortedPipelineStages],
  );
  const stateItems = state.items;
  const totalCount = state.totalCount;
  const customFieldColumns = useHiddenCustomFieldColumns("crm.opportunity", stateItems);
  const columns = useMemo(
    () => [...baseColumns, ...customFieldColumns],
    [baseColumns, customFieldColumns],
  );

  const swimlaneSetting = boardSettings.swimlaneMode;
  const densitySetting = boardSettings.cardDensity;
  const wipLimits = boardSettings.wipLimits;
  const mappedSwimlaneMode = swimlaneSetting === "dealType" ? "custom" : swimlaneSetting;
  const swimlaneField =
    swimlaneSetting === "assignee"
      ? "ownerDisplayName"
      : swimlaneSetting === "account"
        ? "accountDisplayName"
        : swimlaneSetting === "dealType"
          ? "dealKind"
          : undefined;
  const mappedDensity =
    densitySetting === "Compact"
      ? "compact"
      : densitySetting === "Executive"
        ? "comfortable"
        : "standard";

  const kpiCards = useMemo(
    () =>
      buildOpportunitiesKpiItems({
        items: stateItems,
        totalCount,
        pipelineStages: sortedPipelineStages,
        baseCurrency,
        convertAmount,
        language,
        t,
      }),
    [stateItems, totalCount, sortedPipelineStages, baseCurrency, convertAmount, language, t],
  );
  const statusTabs = useMemo(
    () => buildOpportunitiesStatusTabs({ items: stateItems, totalCount, t }),
    [stateItems, totalCount, t],
  );

  const crudConfig = useMemo<CrudConfig<CrmOpportunity>>(
    () => ({
      titleKey: "crmOpportunities.title",
      subtitleKey: "crmOpportunities.subtitle",
      resource: "crm.opportunities",
      tableId: "crm.opportunities",
      dataExchange: {
        entityKey: "crm.opportunity",
        enableMultiSheetMigration: true,
        hideToolbarActions: true,
      },
      hidePageHeader: true,
      hideActionButtons: true,
      stickyActions: true,
      integratedToolbar: true,
      enableColumnResizing: true,
      enableDensityToggle: true,
      enableBulkActions: true,
      bulkActions: [
        ...(onBulkAssign
          ? [
              {
                label: t("crmOpportunities.bulk.assign", { defaultValue: "Assign" }),
                icon: <UserCheck className="size-3.5" />,
                requiredPermission: CRM_PERMISSIONS.RECORDS_ASSIGN,
                onClick: async (ids: string[]) => onBulkAssign(ids),
              },
            ]
          : []),
        ...(onBulkStage
          ? [
              {
                label: t("crmOpportunities.bulk.changeStage", { defaultValue: "Change stage" }),
                icon: <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />,
                requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_STAGE,
                onClick: async (ids: string[]) => onBulkStage(ids),
              },
            ]
          : []),
        ...(onBulkExport
          ? [
              {
                label: t("crmOpportunities.bulk.exportSelected", {
                  defaultValue: "Export selected",
                }),
                icon: <Download className="size-3.5" />,
                requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_EXPORT,
                onClick: onBulkExport,
              },
            ]
          : []),
      ] satisfies BulkAction[],
      kpiCards,
      kpiStyle: "compact",
      kpiCollapsible: true,
      defaultSummaryCollapsed: true,
      statusTabs,
      activeStatusTab: statusFilter ?? "all",
      onStatusTabChange: (key) =>
        handleStatusFilterChange(key === "all" ? undefined : (key as OpportunityStatus)),
      statusTabsVariant: "underline",
      searchConfig: { enabled: true, placeholder: t("crmOpportunities.actions.searchPlaceholder") },
      viewSwitchPosition: "toolbar",
      viewModes: ["Table", "Kanban", "CardGrid", "SplitPane"],
      defaultView: (defaultDealViewMode as CrudViewMode) || "Kanban",
      permissions: {
        canView: CRM_PERMISSIONS.OPPORTUNITIES_READ,
        canCreate: CRM_PERMISSIONS.OPPORTUNITIES_CREATE,
        canUpdate: CRM_PERMISSIONS.OPPORTUNITIES_UPDATE,
        canDelete: false,
      },
      getRowHref: (opp) => `/crm/opportunities/${encodeURIComponent(opp.id)}`,
      detailDrawerTitle: (opp) => opp.title,
      detailDrawerSubtitle: (opp) =>
        [
          opp.accountDisplayName || opp.canonicalContactDisplayName || opp.primaryContactName,
          t("crmOpportunities.drawer.opportunityRef", { defaultValue: "Opportunity" }),
        ]
          .filter(Boolean)
          .join(" · "),
      renderDetailDrawer: (opp, helpers) => (
        <OpportunityDetailDrawerBody
          opp={opp}
          pipelineStages={sortedPipelineStages}
          language={language}
          t={t}
          onNavigateFullPage={helpers.close}
        />
      ),
      toolbarContent: (
        <OpportunitiesToolbarContent
          t={t}
          isRtl={isRtl}
          activeDealWorkflowId={activeDealWorkflowId}
          onSelectWorkflow={(id) => setActiveWorkflow("deal", id)}
          dealWorkflows={dealWorkflows}
          stageFilter={stageFilter}
          onStageFilterChange={handleStageFilterChange}
          stages={stages}
          statusFilter={statusFilter}
          onStatusFilterChange={handleStatusFilterChange}
          statuses={statuses}
          hideStatusFilter
          activeFilterCount={activeFilterCount}
          onOpenFilters={onOpenFilters}
        />
      ),
      kanbanGroupField: "stageKey",
      workflowKanbanConfig: {
        cardDensity: mappedDensity,
        swimlaneMode: mappedSwimlaneMode,
        swimlaneField,
        enableKeyboardMove: true,
        onAddItemToStage: onAddItemToStage ?? (() => setIsCreateOpen(true)),
        addItemLabel: t("crmOpportunities.kanban.addDeal", { defaultValue: "Add opportunity" }),
        stages: sortedPipelineStages.map((stg) => {
          const ext = stg as PipelineStageConfig & {
            customColorHex?: string;
            properties?: Record<string, string>;
          };
          const category = (stg.statusCategory || "in_progress") as CrmWorkflowStageCategory;
          const colorToken = resolveDefaultStageColor(
            stg.stageKey,
            category,
            stg.sortOrder,
            stg.color as CrmStageColorToken | undefined,
          );
          const colorMeta = STAGE_COLOR_PALETTE[colorToken];
          const wipOverride = wipLimits?.[stg.stageKey]?.max;
          const propWip = ext.properties?.wipLimit ? Number(ext.properties.wipLimit) : undefined;
          return {
            stageKey: stg.stageKey,
            label: isRtl && stg.labelAr ? stg.labelAr : stg.labelEn,
            category,
            colorClass: colorMeta.badgeClass,
            swatchClass: colorMeta.swatchClass,
            customColorHex: ext.customColorHex || ext.properties?.customColorHex,
            wipLimit: wipOverride ?? propWip,
            headerSummary: (items) => (
              <KanbanStageValueSummary
                stageKey={stg.stageKey}
                items={items}
                allItems={stateItems}
                onDropStage={handleOpportunityStageTransition}
              />
            ),
          };
        }),
        stageField: "stageKey",
        evaluateDropTarget: (opp: CrmOpportunity, targetStageKey: string) => {
          const evalResult = evaluateDealStageTransition(opp, targetStageKey, isRtl, { crmRoles });
          const parallelCount = evalResult.matchedTransitions?.length ?? 1;
          return {
            state: evalResult.status,
            actionLabel: evalResult.actionLabel || evalResult.matchedTransition?.nameEn,
            transitionId: evalResult.matchedTransition?.id,
            transitions: evalResult.matchedTransitions,
            badgeText:
              evalResult.status === "blocked"
                ? evalResult.reason ||
                  t("crmOpportunities.kanban.blocked", { defaultValue: "Transition Blocked" })
                : parallelCount > 1
                  ? t("crmOpportunities.kanban.pathsAvailable", {
                      count: parallelCount,
                      defaultValue: `${parallelCount} Paths Available`,
                    })
                  : evalResult.status === "allowed_screen_required"
                    ? t("crmOpportunities.kanban.opensTransitionScreen", {
                        defaultValue: "Opens Transition Screen",
                      })
                    : t("crmOpportunities.kanban.instantMove", { defaultValue: "Instant Move" }),
            reason: evalResult.reason,
          };
        },
        renderCard: (opp: CrmOpportunity) => {
          const currentStageIndex = sortedPipelineStages.findIndex(
            (s) => s.stageKey === opp.stageKey,
          );
          return (
            <KanbanCard
              opportunity={opp}
              currentStageIndex={currentStageIndex >= 0 ? currentStageIndex : 0}
              totalStages={sortedPipelineStages.length || 5}
              cardDensity={densitySetting}
              onMoveForward={(deal) => {
                const idx = sortedPipelineStages.findIndex((s) => s.stageKey === deal.stageKey);
                const nextStage = sortedPipelineStages[idx + 1]?.stageKey;
                if (nextStage) void handleOpportunityStageTransition(deal, nextStage);
              }}
              onMoveBackward={(deal) => {
                const idx = sortedPipelineStages.findIndex((s) => s.stageKey === deal.stageKey);
                const prevStage = sortedPipelineStages[idx - 1]?.stageKey;
                if (prevStage) void handleOpportunityStageTransition(deal, prevStage);
              }}
            />
          );
        },
        onMoveItem: (
          opp: CrmOpportunity,
          targetStageKey: string,
          evalResult?: DropEvaluationResult,
        ) => {
          void handleOpportunityStageTransition(opp, targetStageKey, evalResult);
        },
      },
      renderCardGridItem: (opp, actions) =>
        renderOpportunityCardGridItem(opp, actions, language, handleSelectOpportunity),
      renderSplitDetail: (opp, actions) => renderOpportunitySplitDetail(opp, actions, language, t),
      columns,
      getActions: (_vm, tFn): CrudAction<CrmOpportunity>[] => [
        {
          label: tFn("crmOpportunities.actions.viewDetails") || "View Details",
          icon: <ArrowUpRight className="size-3.5" />,
          onClick: handleSelectOpportunity,
        },
        {
          label: tFn("crmOpportunities.actions.editOpportunity") || "Edit opportunity",
          icon: <Pencil className="size-3.5" />,
          isEdit: true,
          requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_UPDATE,
          onClick: handleSelectOpportunity,
        },
        {
          label: tFn("crmOpportunities.actions.moveStage") || "Move Stage",
          icon: <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />,
          requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_STAGE,
          show: (opp: CrmOpportunity) => opp.status === "Open",
          onClick: (opp: CrmOpportunity) => {
            const idx = sortedPipelineStages.findIndex((s) => s.stageKey === opp.stageKey);
            const nextKey =
              sortedPipelineStages[idx + 1]?.stageKey ??
              sortedPipelineStages.find((s) => s.stageKey !== opp.stageKey)?.stageKey ??
              "default.qualification";
            onOpenTransitionModal(opp, nextKey);
          },
        },
        {
          label: tFn("crmOpportunities.actions.closeWon") || "Close Won",
          icon: <CheckCircle className="size-3.5 text-success" />,
          requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_CLOSE,
          show: (opp: CrmOpportunity) => opp.status === "Open",
          onClick: (opp: CrmOpportunity) => onOpenTransitionModal(opp, "default.closed_won"),
        },
        {
          label: tFn("crmOpportunities.actions.closeLost") || "Close Lost",
          icon: <XCircle className="size-3.5 text-destructive" />,
          variant: "destructive" as const,
          requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_CLOSE,
          show: (opp: CrmOpportunity) => opp.status === "Open",
          onClick: (opp: CrmOpportunity) => onOpenTransitionModal(opp, "default.closed_lost"),
        },
        {
          label: tFn("crmOpportunities.actions.assignOwner") || "Assign Owner",
          icon: <UserCheck className="size-3.5" />,
          requiredPermission: CRM_PERMISSIONS.RECORDS_ASSIGN,
          show: (opp: CrmOpportunity) => opp.status === "Open",
          onClick: openAssignOwnerDialog,
        },
        {
          label: tFn("crmOpportunities.actions.reopen") || "Reopen",
          icon: <RotateCcw className="size-3.5 text-nx-accent" />,
          requiredPermission: CRM_PERMISSIONS.OPPORTUNITIES_REOPEN,
          show: (opp: CrmOpportunity) => opp.status !== "Open",
          onClick: (opp: CrmOpportunity) => onOpenTransitionModal(opp, "default.discovery"),
        },
      ],
      customTableProps: {
        toolbarActiveFilterCount: activeFilterCount,
        onRefresh,
        toolbarFilters: onDrawerFiltersChange ? (
          <div className="md:hidden">
            <OpportunitiesFiltersFields
              t={t}
              activeDealWorkflowId={activeDealWorkflowId}
              onSelectWorkflow={(id) => setActiveWorkflow("deal", id)}
              dealWorkflows={dealWorkflows}
              stages={stages}
              stageKey={stageFilter}
              onStageKeyChange={handleStageFilterChange}
              filters={drawerFilters}
              onFiltersChange={onDrawerFiltersChange}
              availableSources={availableSources}
              baseCurrency={baseCurrency}
            />
          </div>
        ) : undefined,
        emptyMessage: (
          <EmptyState
            title={t("crmOpportunities.table.emptyTitle")}
            description={t("crmOpportunities.table.emptyDescription")}
          />
        ),
      },
      onCreateClick: () => setIsCreateOpen(true),
    }),
    [
      kpiCards,
      statusTabs,
      defaultDealViewMode,
      isRtl,
      activeDealWorkflowId,
      dealWorkflows,
      stageFilter,
      stages,
      statusFilter,
      statuses,
      sortedPipelineStages,
      stateItems,
      wipLimits,
      densitySetting,
      mappedDensity,
      mappedSwimlaneMode,
      swimlaneField,
      handleOpportunityStageTransition,
      onOpenTransitionModal,
      language,
      handleSelectOpportunity,
      columns,
      t,
      setActiveWorkflow,
      handleStageFilterChange,
      handleStatusFilterChange,
      setIsCreateOpen,
      openAssignOwnerDialog,
      onAddItemToStage,
      activeFilterCount,
      drawerFilters,
      availableSources,
      baseCurrency,
      onDrawerFiltersChange,
      onOpenFilters,
      onRefresh,
      onBulkAssign,
      onBulkStage,
      onBulkExport,
    ],
  );

  return { crudConfig, columns };
}
