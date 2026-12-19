"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { AlertCircle, RotateCcw, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { CrmShell, CRM_PERMISSIONS, CRM_TAB_ROUTES, type CrmTabId } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import { usePipelineStudioViewModel } from "../viewmodels/usePipelineStudioViewModel";
import { CrmPipelineAccessDialog } from "../components/studio/CrmPipelineAccessDialog";
import { CrmWorkflowsDirectorySection } from "../components/studio/CrmWorkflowsDirectorySection";
import { CrmWorkflowFullscreenStudio } from "../components/studio/CrmWorkflowFullscreenStudio";
import { CrmWorkflowStudioDialogs } from "../components/studio/CrmWorkflowStudioDialogs";
import { PipelineStudioSkeleton } from "../components/studio/PipelineStudioSkeleton";

/** Props for `PipelineManagementView`. */
export interface PipelineManagementViewProps {
  defaultOpenStudio?: boolean;
}

/**
 * Operational CRM Workflows Directory & Full-Screen 2D Studio entry view (<195 lines).
 */
export function PipelineManagementView({
  defaultOpenStudio = false,
}: PipelineManagementViewProps = {}) {
  const router = useRouter();
  const { t, language } = useI18n();
  const isAr = language === "ar";
  const canReadPipelines = usePermission(CRM_PERMISSIONS.PIPELINES_READ);
  const canManagePipelines = usePermission(CRM_PERMISSIONS.PIPELINES_MANAGE);
  const vm = usePipelineStudioViewModel(defaultOpenStudio);
  const [accessDialogWorkflowId, setAccessDialogWorkflowId] = useState<string | null>(null);
  const accessDialogWorkflow: CrmWorkflowDefinition | null =
    vm.workflows.find((w) => w.id === accessDialogWorkflowId) ?? null;
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const pendingReturnWorkflowIdRef = useRef<string | null>(null);
  const restoreDirectoryFocusRef = useRef(false);

  const handleOpenStudioForWorkflow = (workflowId: string) => {
    pendingReturnWorkflowIdRef.current = workflowId;
    vm.openStudioForWorkflow(workflowId);
  };

  const handleBackToList = () => {
    restoreDirectoryFocusRef.current = true;
    vm.setIsStudioOpen(false);
  };

  const { isStudioOpen, isHydrating, selectedWorkflowId } = vm;

  useEffect(() => {
    if (isStudioOpen || isHydrating || !restoreDirectoryFocusRef.current) return;
    restoreDirectoryFocusRef.current = false;
    const targetWorkflowId = pendingReturnWorkflowIdRef.current ?? selectedWorkflowId;
    pendingReturnWorkflowIdRef.current = null;
    const container = pageContainerRef.current;
    if (!container) return;

    const targetTestId = targetWorkflowId ? `workflow-edit-studio-${targetWorkflowId}` : null;
    const matchingTrigger = targetTestId
      ? Array.from(container.querySelectorAll<HTMLElement>("[data-testid]")).find(
          (element) => element.dataset.testid === targetTestId,
        )
      : undefined;
    const fallbackTarget =
      container.querySelector<HTMLElement>('[data-testid="create-workflow-btn"]') ??
      container.querySelector<HTMLElement>('[data-testid="workflows-directory-search-input"]') ??
      container.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
    (matchingTrigger ?? fallbackTarget)?.focus();
  }, [isStudioOpen, isHydrating, selectedWorkflowId]);

  const handleTabChange = (tab: CrmTabId) => {
    const route = CRM_TAB_ROUTES[tab];
    if (route) router.push(route);
  };

  if (!canReadPipelines && !canManagePipelines) {
    return (
      <CrmShell activeTab="pipelines" onTabChange={handleTabChange}>
        <Card
          className="p-6 border border-nx-line bg-nx-surface flex items-start gap-3"
          data-testid="pipelines-access-denied"
        >
          <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h1 className="text-base font-bold text-nx-ink">{t("crm.errors.accessDenied")}</h1>
            <p className="text-xs text-nx-ink-2">
              {t("crmWorkflows.pipelinesPage.directorySubtitle")}
            </p>
          </div>
        </Card>
      </CrmShell>
    );
  }

  if (vm.isHydrating) {
    return (
      <CrmShell activeTab="pipelines" onTabChange={handleTabChange}>
        <div className="space-y-6 pb-8" data-testid="pipeline-management-page">
          <PipelineStudioSkeleton />
        </div>
      </CrmShell>
    );
  }

  return (
    <div ref={pageContainerRef} className="space-y-6 pb-8" data-testid="pipeline-management-page">
      {vm.isConcurrencyConflict && (
        <Alert
          variant="destructive"
          data-testid="pipeline-concurrency-conflict-banner"
          className="border-destructive/40 bg-destructive/10"
        >
          <AlertCircle className="size-4" />
          <AlertTitle>{t("crmWorkflows.pipelinesPage.conflictBannerTitle")}</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>{t("crmWorkflows.pipelinesPage.conflictBannerMessage")}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void vm.handleReloadLatestPipeline()}
              data-testid="pipeline-reload-latest-btn"
              className="h-7 text-xs shrink-0"
            >
              <RotateCcw className="size-3 me-1.5" />
              {t("crmWorkflows.pipelinesPage.reloadLatestBtn")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {vm.syncError && !vm.isConcurrencyConflict && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("common.error")}</AlertTitle>
          <AlertDescription>{vm.syncError}</AlertDescription>
        </Alert>
      )}
      {!vm.isStudioOpen ? (
        <CrmShell activeTab="pipelines" onTabChange={handleTabChange}>
          <CrmWorkflowsDirectorySection
            t={t}
            isAr={isAr}
            workflows={vm.workflows}
            canManagePipelines={canManagePipelines}
            activeDealWorkflowId={vm.activeDealWorkflowId}
            activeLeadWorkflowId={vm.activeLeadWorkflowId}
            directoryFilter={vm.directoryFilter}
            setDirectoryFilter={vm.setDirectoryFilter}
            directorySearch={vm.directorySearch}
            setDirectorySearch={vm.setDirectorySearch}
            filteredDirectoryWorkflows={vm.filteredDirectoryWorkflows}
            onOpenCreateWorkflow={(type) => {
              vm.setNewWfEntityType(type);
              vm.setCreateWorkflowModalOpen(true);
            }}
            onOpenStudioForWorkflow={handleOpenStudioForWorkflow}
            onCloneWorkflow={vm.handleCloneWorkflow}
            onActivateWorkflow={vm.handleActivateWorkflow}
            onDeleteWorkflow={vm.handleDeleteWorkflow}
            onManageAccess={(wf) => setAccessDialogWorkflowId(wf.id)}
          />
        </CrmShell>
      ) : (
        <CrmWorkflowFullscreenStudio
          t={t}
          isAr={isAr}
          canManagePipelines={canManagePipelines}
          workflows={vm.workflows}
          selectedWorkflow={vm.selectedWorkflow}
          selectedWorkflowId={vm.selectedWorkflowId}
          activeEntity={vm.activeEntity}
          viewMode={vm.viewMode}
          setViewMode={vm.setViewMode}
          zoom={vm.zoom}
          setZoom={vm.setZoom}
          activeStages={vm.activeStages}
          transitions={vm.transitions}
          selectedStage={vm.selectedStage}
          selectedTransition={vm.selectedTransition}
          selectedStageKey={vm.selectedStageKey}
          selectedTransitionId={vm.selectedTransitionId}
          setSelectedStageKey={vm.setSelectedStageKey}
          setSelectedTransitionId={vm.setSelectedTransitionId}
          hasChanges={vm.hasChanges}
          validationBanner={vm.validationBanner}
          setValidationBanner={vm.setValidationBanner}
          crmCustomFields={vm.crmCustomFields}
          openRuleCatalogSignal={vm.openRuleCatalogSignal}
          onSelectWorkflow={vm.openStudioForWorkflow}
          onSwitchEntity={vm.handleSwitchEntity}
          onBackToList={handleBackToList}
          onResetDraft={vm.handleResetDraft}
          onSave={vm.handleSave}
          onValidateRules={vm.handleValidateRules}
          onImportWorkflowJson={vm.handleImportWorkflowJson}
          onOpenAddStage={() => vm.setAddStageModalOpen(true)}
          onOpenAddTransition={vm.openAddTransitionWithPreselect}
          onOpenRuleForStage={vm.handleOpenRuleForStage}
          onNodeMove={vm.handleNodeMove}
          onStageChange={vm.handleStageChange}
          onToggleAllowAnyTransition={vm.handleToggleAllowAnyTransition}
          onMoveOrder={vm.handleMoveStageOrder}
          onRemoveStage={vm.handleRemoveStage}
          onReplaceStage={vm.handleReplaceStage}
          onTransitionChange={vm.handleTransitionChange}
          onDeleteTransition={vm.handleDeleteTransition}
          onCreateTransition={vm.openAddTransitionWithPreselect}
          onAddCrmCustomField={vm.addCrmCustomField}
          onApplyLayoutPositions={vm.handleApplyLayoutPositions}
          canUndo={vm.canUndo}
          canRedo={vm.canRedo}
          onUndo={vm.handleUndo}
          onRedo={vm.handleRedo}
        />
      )}

      <CrmWorkflowStudioDialogs
        t={t}
        isAr={isAr}
        activeEntity={vm.activeEntity}
        activeStages={vm.activeStages}
        addStageModalOpen={vm.addStageModalOpen}
        setAddStageModalOpen={vm.setAddStageModalOpen}
        newStageNameEn={vm.newStageNameEn}
        setNewStageNameEn={vm.setNewStageNameEn}
        newStageNameAr={vm.newStageNameAr}
        setNewStageNameAr={vm.setNewStageNameAr}
        newStageProb={vm.newStageProb}
        setNewStageProb={vm.setNewStageProb}
        newStageSla={vm.newStageSla}
        setNewStageSla={vm.setNewStageSla}
        newStageColorToken={vm.newStageColorToken}
        setNewStageColorToken={vm.setNewStageColorToken}
        newStageCustomHex={vm.newStageCustomHex}
        setNewStageCustomHex={vm.setNewStageCustomHex}
        newStageConvertsLead={vm.newStageConvertsLead}
        setNewStageConvertsLead={vm.setNewStageConvertsLead}
        newStageAutoConnect={vm.newStageAutoConnect}
        setNewStageAutoConnect={vm.setNewStageAutoConnect}
        newStageAllowFromAny={vm.newStageAllowFromAny}
        setNewStageAllowFromAny={vm.setNewStageAllowFromAny}
        onAddStageSubmit={vm.handleAddStageSubmit}
        addTransitionModalOpen={vm.addTransitionModalOpen}
        setAddTransitionModalOpen={vm.setAddTransitionModalOpen}
        newTransFrom={vm.newTransFrom}
        setNewTransFrom={vm.setNewTransFrom}
        newTransTo={vm.newTransTo}
        setNewTransTo={vm.setNewTransTo}
        newTransNameEn={vm.newTransNameEn}
        setNewTransNameEn={vm.setNewTransNameEn}
        newTransNameAr={vm.newTransNameAr}
        setNewTransNameAr={vm.setNewTransNameAr}
        onAddTransitionSubmit={vm.handleAddTransitionSubmit}
        createWorkflowModalOpen={vm.createWorkflowModalOpen}
        setCreateWorkflowModalOpen={vm.setCreateWorkflowModalOpen}
        newWfEntityType={vm.newWfEntityType}
        setNewWfEntityType={vm.setNewWfEntityType}
        newWfTemplateId={vm.newWfTemplateId}
        setNewWfTemplateId={vm.setNewWfTemplateId}
        availableTemplates={vm.availableTemplates}
        newWfNameEn={vm.newWfNameEn}
        setNewWfNameEn={vm.setNewWfNameEn}
        newWfNameAr={vm.newWfNameAr}
        setNewWfNameAr={vm.setNewWfNameAr}
        newWfDescEn={vm.newWfDescEn}
        setNewWfDescEn={vm.setNewWfDescEn}
        newWfDescAr={vm.newWfDescAr}
        setNewWfDescAr={vm.setNewWfDescAr}
        onCreateWorkflowSubmit={vm.handleCreateWorkflowSubmit}
      />

      <CrmPipelineAccessDialog
        workflow={accessDialogWorkflow}
        open={Boolean(accessDialogWorkflow)}
        onOpenChange={(open) => {
          if (!open) setAccessDialogWorkflowId(null);
        }}
      />
    </div>
  );
}
