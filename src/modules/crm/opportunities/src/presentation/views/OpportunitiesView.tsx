"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { AlertCircle, Plus, SlidersHorizontal } from "lucide-react";
import {
  CRM_PERMISSIONS,
  CrmShell,
  CrmSectionHeader,
  CrmWorkspaceScopeBar,
  useCrmAccessScope,
  useCrmClientPrefsStore,
  useCrmCurrency,
} from "@modules/crm/shared";
import {
  useCrmWorkflowGovernanceQuery,
  useCrmWorkflowsStore,
  CrmWorkflowTransitionDialog,
  type CrmWorkflowTransitionSubmitPayload,
  type EvaluatedWorkflowTransition,
} from "@modules/crm/types";
import {
  GenericCrudView,
  type DropEvaluationResult,
} from "@core/crud/components/generic-crud-view";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { CreateOpportunityDialog } from "../components/CreateOpportunityDialog";
import { AssignOwnerDialog } from "../components/AssignOwnerDialog";
import { type BoardSettingsConfig } from "../components/BoardSettingsDialog";
import { OpportunitiesOverlays } from "../components/OpportunitiesOverlays";
import { useOpportunitiesViewModel } from "../viewmodels/useOpportunitiesViewModel";
import { useOpportunitiesCrudConfig } from "../viewmodels/useOpportunitiesCrudConfig";
import { useOpportunitiesBulkAndFilterState } from "../viewmodels/useOpportunitiesBulkAndFilterState";
import {
  buildOpportunityFilterOptions,
  evaluateDealStageTransition,
  mapDealTransitionPayload,
} from "../utils/opportunityTransitionHelpers";
import type { CrmOpportunity } from "../../domain/entities/OpportunityEntity";

/** Primary CRM Opportunities & Commercial Deals pipeline workspace view (<200 lines). */
export function OpportunitiesView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shouldAutoOpenCreate = searchParams?.get("create") === "1";
  const queryAccountId = searchParams?.get("accountId") || "";
  const queryPartyId = searchParams?.get("partyId") || "";
  const [autoOpenedCreate, setAutoOpenedCreate] = useState(false);
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const { baseCurrency, effectiveDealViewMode, effectivePipelineCode } = useCrmCurrency();
  const { scopeSummary } = useCrmAccessScope("opportunity");
  const canCreateOpp = usePermission(CRM_PERMISSIONS.OPPORTUNITIES_CREATE);

  const persistedBoardSettings = useCrmClientPrefsStore((s) => s.boardSettings);
  const setPersistedBoardSettings = useCrmClientPrefsStore((s) => s.setBoardSettings);
  const workflows = useCrmWorkflowsStore((s) => s.workflows);
  const activeDealWorkflowId = useCrmWorkflowsStore((s) => s.activeDealWorkflowId);
  const setActiveWorkflow = useCrmWorkflowsStore((s) => s.setActiveWorkflow);
  const { crmRoles } = useCrmWorkflowGovernanceQuery();
  const dealWorkflows = workflows.filter((w) => w.entityType === "deal");
  const [appliedDefaultPipeline, setAppliedDefaultPipeline] = useState(false);

  useEffect(() => {
    if (appliedDefaultPipeline || !effectivePipelineCode || dealWorkflows.length === 0) return;
    const match = dealWorkflows.find(
      (wf) =>
        wf.code?.toLowerCase() === effectivePipelineCode.toLowerCase() ||
        wf.id.toLowerCase() === effectivePipelineCode.toLowerCase(),
    );
    if (match && match.id !== activeDealWorkflowId) {
      setActiveWorkflow("deal", match.id);
    }
    setAppliedDefaultPipeline(true);
  }, [
    appliedDefaultPipeline,
    effectivePipelineCode,
    dealWorkflows,
    activeDealWorkflowId,
    setActiveWorkflow,
  ]);

  const [isBoardSettingsOpen, setIsBoardSettingsOpen] = useState(false);
  const [createInitialStageKey, setCreateInitialStageKey] = useState<string | undefined>(undefined);
  const boardSettings: BoardSettingsConfig = persistedBoardSettings ?? {
    swimlaneMode: "none",
    cardDensity: "Standard",
    wipLimits: {},
  };

  const activeDealWorkflow = dealWorkflows.find((w) => w.id === activeDealWorkflowId);
  const viewModel = useOpportunitiesViewModel(undefined, activeDealWorkflow?.backendPipelineId);
  const {
    state,
    search,
    stageFilter,
    statusFilter,
    scopeFilter,
    ownerUserIdFilter,
    ownerTeamIdFilter,
    pipelineStages,
    isCreateOpen,
    isAssignOwnerOpen,
    activeOpportunity,
    isSubmitting,
    submitError,
    setIsCreateOpen,
    setIsAssignOwnerOpen,
    setSubmitError,
    handleSearchChange,
    handleStageFilterChange,
    handleStatusFilterChange,
    handleScopeFilterChange,
    handleOwnerUserIdFilterChange,
    handleOwnerTeamIdFilterChange,
    handleCreateOpportunity,
    handleMoveStage,
    handleMoveStageOptimistic,
    handleAssignOwner,
    openAssignOwnerDialog,
    clearSubmitError,
    refresh,
  } = viewModel;
  const [transitionTarget, setTransitionTarget] = useState<{
    opportunity: CrmOpportunity;
    targetStageKey: string;
    evalResult: EvaluatedWorkflowTransition;
  } | null>(null);
  const [isTransitionDialogOpen, setIsTransitionDialogOpen] = useState(false);

  useEffect(() => {
    if (shouldAutoOpenCreate && canCreateOpp && !autoOpenedCreate) {
      setAutoOpenedCreate(true);
      setIsCreateOpen(true);
    }
  }, [shouldAutoOpenCreate, canCreateOpp, autoOpenedCreate, setIsCreateOpen]);

  const { stages, statuses } = buildOpportunityFilterOptions(pipelineStages, isRtl, t);
  const bf = useOpportunitiesBulkAndFilterState({
    items: state.items,
    totalCount: state.totalCount,
    stageFilter,
    statusFilter,
    onStageFilterChange: handleStageFilterChange,
    onStatusFilterChange: handleStatusFilterChange,
    setSelectedItems: viewModel.setSelectedItems,
    refresh,
    t,
  });
  const filteredViewModel = {
    ...viewModel,
    items: bf.filteredItems,
    state: { ...state, items: bf.filteredItems, totalCount: bf.effectiveTotalCount },
  };
  const openTransitionModal = useCallback(
    (opp: CrmOpportunity, targetStageKey: string) => {
      const evalResult = evaluateDealStageTransition(opp, targetStageKey, isRtl, { crmRoles });
      if (evalResult.status === "blocked") {
        setSubmitError(
          evalResult.reason ||
            t("crmOpportunities.kanban.blocked", { defaultValue: "Transition Blocked" }),
        );
        return;
      }
      clearSubmitError();
      setTransitionTarget({ opportunity: opp, targetStageKey, evalResult });
      setIsTransitionDialogOpen(true);
    },
    [clearSubmitError, crmRoles, isRtl, setSubmitError, t],
  );

  const handleOpportunityStageTransition = useCallback(
    async (
      opp: CrmOpportunity,
      targetStageKey: string,
      _dropEval?: DropEvaluationResult,
    ): Promise<boolean> => {
      if (opp.stageKey === targetStageKey) return true;
      const evalResult = evaluateDealStageTransition(opp, targetStageKey, isRtl, { crmRoles });
      if (evalResult.status === "blocked") {
        setSubmitError(
          evalResult.reason ||
            t("crmOpportunities.kanban.blocked", { defaultValue: "Transition Blocked" }),
        );
        return false;
      }
      if (evalResult.status === "allowed_screen_required") {
        clearSubmitError();
        setTransitionTarget({ opportunity: opp, targetStageKey, evalResult });
        setIsTransitionDialogOpen(true);
        return false;
      }
      return await handleMoveStageOptimistic(opp, targetStageKey);
    },
    [clearSubmitError, crmRoles, handleMoveStageOptimistic, isRtl, setSubmitError, t],
  );

  const handleTransitionDialogSubmit = useCallback(
    async (payload: CrmWorkflowTransitionSubmitPayload) => {
      if (!transitionTarget?.opportunity) return false;
      const success = await handleMoveStage(
        mapDealTransitionPayload(
          transitionTarget.opportunity.id,
          payload,
          transitionTarget.opportunity.rowVersion,
        ),
      );
      if (success !== false) {
        setIsTransitionDialogOpen(false);
        setTransitionTarget(null);
      }
      return success;
    },
    [handleMoveStage, transitionTarget],
  );

  const handleAddItemToStage = useCallback(
    (stageKey: string) => {
      setCreateInitialStageKey(stageKey);
      setIsCreateOpen(true);
    },
    [setIsCreateOpen],
  );

  const { crudConfig, columns } = useOpportunitiesCrudConfig({
    router,
    t,
    language,
    state: filteredViewModel.state,
    search,
    handleSearchChange,
    activeDealWorkflowId,
    setActiveWorkflow,
    dealWorkflows,
    stageFilter,
    handleStageFilterChange,
    stages,
    statusFilter,
    handleStatusFilterChange,
    statuses,
    defaultDealViewMode: effectiveDealViewMode,
    pipelineStages,
    boardSettings,
    handleOpportunityStageTransition,
    onOpenTransitionModal: openTransitionModal,
    openAssignOwnerDialog,
    setIsCreateOpen,
    onAddItemToStage: handleAddItemToStage,
    activeFilterCount: bf.activeFilterCount,
    drawerFilters: bf.drawerFilters,
    availableSources: bf.availableSources,
    onDrawerFiltersChange: bf.setDrawerFilters,
    onOpenFilters: () => bf.setIsFiltersOpen(true),
    onRefresh: refresh,
    onBulkAssign: bf.setBulkAssignIds,
    onBulkStage: bf.setBulkStageIds,
    onBulkExport: bf.handleExportSelected,
    crmRoles,
  });

  const fromStage = pipelineStages?.find(
    (s) => s.stageKey === transitionTarget?.opportunity.stageKey,
  );
  const toStage = pipelineStages?.find((s) => s.stageKey === transitionTarget?.targetStageKey);
  const transitionRecord = transitionTarget?.opportunity
    ? {
        ...transitionTarget.opportunity,
        contactDisplayName: transitionTarget.opportunity.primaryContactName,
        estimatedValue: transitionTarget.opportunity.estimatedAmount,
        currency: transitionTarget.opportunity.currencyCode,
      }
    : null;

  return (
    <CrmShell
      activeTab="deals"
      onTabChange={(tab) => {
        if (tab !== "deals") router.push(tab === "overview" ? "/crm" : `/crm/${tab}`);
      }}
    >
      <div className="space-y-3.5" dir={isRtl ? "rtl" : "ltr"}>
        <CrmSectionHeader
          title={t("crmOpportunities.title")}
          subtitle={t("crmOpportunities.subtitle")}
          badge={t("crmOpportunities.overview.dealsBadge", {
            count: bf.effectiveTotalCount,
            defaultValue: `${bf.effectiveTotalCount} deals`,
          })}
          actions={
            <div className="flex flex-wrap items-center gap-1.5 max-w-full">
              <DataExchangeToolbarActions
                entityKey="crm.opportunity"
                enableMultiSheetMigration
                activeSearch={search}
                onImportComplete={refresh}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsBoardSettingsOpen(true)}
                className="h-8 gap-1.5 shrink-0 font-medium text-xs"
                data-testid="board-settings-button"
              >
                <SlidersHorizontal className="size-3.5" />
                <span className="hidden sm:inline">
                  {t("crmOpportunities.boardSettings.buttonLabel")}
                </span>
              </Button>
              {canCreateOpp && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsCreateOpen(true)}
                  className="h-8 gap-1.5 shrink-0 text-xs font-bold"
                  data-testid="create-opportunity-button"
                >
                  <Plus className="size-3.5" />
                  <span className="sm:hidden">
                    {t("crm.actions.newShort", { defaultValue: "New" })}
                  </span>
                  <span className="hidden sm:inline">{t("crmOpportunities.actions.newDeal")}</span>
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
          <Alert
            variant="destructive"
            data-testid="opportunities-transition-error-banner"
            className="mb-4"
            dir={isRtl ? "rtl" : "ltr"}
          >
            <AlertCircle className="size-4" />
            <AlertTitle>
              {t("crmOpportunities.overview.errorTitle", { defaultValue: "Transition Blocked" })}
            </AlertTitle>
            <AlertDescription className="mt-1 flex items-center justify-between gap-3">
              <span className="text-xs">{submitError}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearSubmitError}
                className="text-xs h-7 shrink-0"
              >
                {t("crm.actions.dismiss", { defaultValue: "Dismiss" })}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {state.stage === "failed" && state.items.length === 0 ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>
              {t("crmOpportunities.overview.errorTitle", {
                defaultValue: "Error Loading Opportunities",
              })}
            </AlertTitle>
            <AlertDescription className="flex items-center justify-between">
              <span>{state.error}</span>
              <Button type="button" variant="outline" size="sm" onClick={refresh} className="ms-4">
                {t("crmOpportunities.actions.refresh")}
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <GenericCrudView<CrmOpportunity>
            config={crudConfig}
            columns={columns}
            viewModel={filteredViewModel}
            pagination={viewModel.pagination}
          />
        )}

        <OpportunitiesOverlays
          t={t}
          isRtl={isRtl}
          baseCurrency={baseCurrency}
          activeDealWorkflowId={activeDealWorkflowId}
          onSelectWorkflow={(id) => setActiveWorkflow("deal", id)}
          dealWorkflows={dealWorkflows}
          stages={stages}
          stageFilter={stageFilter}
          pipelineStages={pipelineStages ?? []}
          isFiltersOpen={bf.isFiltersOpen}
          onFiltersOpenChange={bf.setIsFiltersOpen}
          drawerFilters={bf.drawerFilters}
          availableSources={bf.availableSources}
          onApplyFilters={bf.handleApplyDrawerFilters}
          onResetFilters={bf.handleResetDrawerFilters}
          bulkAssignIds={bf.bulkAssignIds}
          onClearBulkAssign={() => bf.setBulkAssignIds(null)}
          onBulkAssignConfirm={bf.handleBulkAssignSubmit}
          bulkStageIds={bf.bulkStageIds}
          onClearBulkStage={() => bf.setBulkStageIds(null)}
          onBulkStageConfirm={bf.handleBulkStageSubmit}
          isBulkSubmitting={bf.isBulkSubmitting}
          isBoardSettingsOpen={isBoardSettingsOpen}
          onBoardSettingsOpenChange={setIsBoardSettingsOpen}
          boardSettings={boardSettings}
          onBoardConfigChange={setPersistedBoardSettings}
        />
        <CreateOpportunityDialog
          open={isCreateOpen}
          onOpenChange={(next) => {
            if (!next) setCreateInitialStageKey(undefined);
            setIsCreateOpen(next);
          }}
          onSubmit={handleCreateOpportunity}
          initialAccountId={queryAccountId || undefined}
          initialPartyId={queryPartyId || undefined}
          initialStageKey={createInitialStageKey}
          isSubmitting={isSubmitting}
          submitError={submitError}
        />
        <AssignOwnerDialog
          open={isAssignOwnerOpen}
          onOpenChange={setIsAssignOwnerOpen}
          opportunity={activeOpportunity}
          onSubmit={handleAssignOwner}
          isSubmitting={isSubmitting}
          submitError={submitError}
        />
        <CrmWorkflowTransitionDialog
          open={isTransitionDialogOpen}
          onOpenChange={setIsTransitionDialogOpen}
          entityType="deal"
          record={transitionRecord}
          fromStageKey={transitionTarget?.opportunity?.stageKey ?? ""}
          toStageKey={transitionTarget?.targetStageKey ?? ""}
          fromStageLabel={
            fromStage
              ? isRtl && fromStage.labelAr
                ? fromStage.labelAr
                : fromStage.labelEn
              : undefined
          }
          toStageLabel={
            toStage ? (isRtl && toStage.labelAr ? toStage.labelAr : toStage.labelEn) : undefined
          }
          evalResult={transitionTarget?.evalResult}
          onSubmit={handleTransitionDialogSubmit}
          isSubmitting={isSubmitting}
          submitError={submitError}
        />
      </div>
    </CrmShell>
  );
}
