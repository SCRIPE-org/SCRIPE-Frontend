"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GitBranch, X } from "lucide-react";
import { Button } from "@core/ui/button";
import {
  CrmSmartGuideModal,
  type CrmCustomFieldDefinition,
  type CrmWorkflowEntityType,
} from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { StudioViewMode } from "../../viewmodels/usePipelineStudioViewModel";
import {
  CrmWorkflowCanvas2D,
  CrmWorkflowStageNode,
  CrmWorkflowTransition,
} from "./CrmWorkflowCanvas2D";
import type { StagePortId } from "./CrmWorkflowCanvasSubViews";
import { CrmWorkflowInspectorPanel } from "./CrmWorkflowInspectorPanel";
import { CrmWorkflowStudioHeader } from "./CrmWorkflowStudioHeader";

/** Props for `CrmWorkflowFullscreenStudio`. */
export interface CrmWorkflowFullscreenStudioProps {
  t: (k: string) => string;
  isAr: boolean;
  canManagePipelines?: boolean;
  workflows: CrmWorkflowDefinition[];
  selectedWorkflow: CrmWorkflowDefinition | undefined;
  selectedWorkflowId: string;
  activeEntity: CrmWorkflowEntityType;
  viewMode: StudioViewMode;
  setViewMode: (mode: StudioViewMode) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  activeStages: CrmWorkflowStageNode[];
  transitions: CrmWorkflowTransition[];
  selectedStage: CrmWorkflowStageNode | null;
  selectedTransition: CrmWorkflowTransition | null;
  selectedStageKey: string | null;
  selectedTransitionId: string | null;
  setSelectedStageKey: (key: string | null) => void;
  setSelectedTransitionId: (id: string | null) => void;
  hasChanges: boolean;
  validationBanner: string | null;
  setValidationBanner: (msg: string | null) => void;
  crmCustomFields: CrmCustomFieldDefinition[];
  openRuleCatalogSignal?: number;
  onSelectWorkflow: (workflowId: string) => void;
  onSwitchEntity: (entity: CrmWorkflowEntityType) => void;
  onBackToList: () => void;
  onResetDraft: () => void;
  onSave: () => void;
  onValidateRules: () => void;
  onImportWorkflowJson?: (
    stages: CrmWorkflowStageNode[],
    transitions: CrmWorkflowTransition[],
  ) => void;
  onOpenAddStage: () => void;
  onOpenAddTransition: (
    fromStageKey?: string,
    toStageKey?: string,
    sourcePort?: StagePortId,
    targetPort?: StagePortId,
  ) => void;
  onOpenRuleForStage: (stageKey: string) => void;
  onNodeMove: (stageKey: string, x: number, y: number) => void;
  onStageChange: (updated: CrmWorkflowStageNode) => void;
  onToggleAllowAnyTransition?: (stageKey: string, allowed: boolean) => void;
  onMoveOrder: (stageKey: string, direction: "up" | "down") => void;
  onRemoveStage: (stageKey: string) => void;
  onReplaceStage?: (stageKeyToRemove: string, replacementStageKey: string) => void;
  onTransitionChange: (updated: CrmWorkflowTransition) => void;
  onDeleteTransition: (transitionId: string) => void;
  onCreateTransition: (fromStageKey?: string, toStageKey?: string) => void;
  onAddCrmCustomField: (field: Omit<CrmCustomFieldDefinition, "id" | "createdAtIso">) => void;
  onApplyLayoutPositions?: (
    positions: Map<string, { x: number; y: number }> | Record<string, { x: number; y: number }>,
  ) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

/** Standalone Full-Viewport 2D Workflow Studio rendered via React Portal above app chrome. */
export function CrmWorkflowFullscreenStudio(props: CrmWorkflowFullscreenStudioProps) {
  const {
    t,
    isAr,
    canManagePipelines = true,
    workflows,
    selectedWorkflow,
    selectedWorkflowId,
    activeEntity,
    viewMode,
    setViewMode,
    zoom,
    setZoom,
    activeStages,
    transitions,
    selectedStage,
    selectedTransition,
    selectedStageKey,
    selectedTransitionId,
    setSelectedStageKey,
    setSelectedTransitionId,
    hasChanges,
    validationBanner,
    setValidationBanner,
    crmCustomFields,
    openRuleCatalogSignal,
    onSelectWorkflow,
    onSwitchEntity,
    onBackToList,
    onResetDraft,
    onSave,
    onValidateRules,
    onImportWorkflowJson,
    onOpenAddStage,
    onOpenAddTransition,
    onOpenRuleForStage,
    onNodeMove,
    onStageChange,
    onToggleAllowAnyTransition,
    onMoveOrder,
    onRemoveStage,
    onReplaceStage,
    onTransitionChange,
    onDeleteTransition,
    onAddCrmCustomField,
    onApplyLayoutPositions,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
  } = props;
  const [guideOpen, setGuideOpen] = useState(false);
  const studioRef = useRef<HTMLDivElement>(null);
  const onBackToListRef = useRef(onBackToList);

  useEffect(() => {
    onBackToListRef.current = onBackToList;
  }, [onBackToList]);

  useEffect(() => {
    const previousActive =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const container = studioRef.current;
    container?.focus();

    const getFocusableElements = (): HTMLElement[] => {
      if (!container) return [];
      const selector =
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
      return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
        (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true",
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const openNestedOverlay = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[role="dialog"], [role="alertdialog"], [data-radix-popper-content-wrapper]',
        ),
      ).some((el) => el !== container);

      if (event.key === "Escape" && !event.defaultPrevented && !openNestedOverlay) {
        event.preventDefault();
        event.stopPropagation();
        onBackToListRef.current();
        return;
      }

      if (event.key === "Tab" && container && !openNestedOverlay) {
        const focusables = getFocusableElements();
        if (focusables.length === 0) {
          event.preventDefault();
          container.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (!active || !container.contains(active)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && (active === first || active === container)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, []);

  const studioElement = (
    <div
      ref={studioRef}
      role="dialog"
      aria-modal="true"
      aria-label={(isAr ? selectedWorkflow?.nameAr : selectedWorkflow?.nameEn) || "Workflow Studio"}
      tabIndex={-1}
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-[900] bg-nx-ground flex flex-col w-screen h-screen overflow-hidden outline-none"
      data-testid="crm-workflow-fullscreen-studio"
    >
      <CrmWorkflowStudioHeader
        t={t}
        isAr={isAr}
        canManagePipelines={canManagePipelines}
        workflows={workflows}
        selectedWorkflow={selectedWorkflow}
        selectedWorkflowId={selectedWorkflowId}
        activeEntity={activeEntity}
        viewMode={viewMode}
        setViewMode={setViewMode}
        activeStages={activeStages}
        transitions={transitions}
        hasChanges={hasChanges}
        setValidationBanner={setValidationBanner}
        onSelectWorkflow={onSelectWorkflow}
        onSwitchEntity={onSwitchEntity}
        onBackToList={onBackToList}
        onResetDraft={onResetDraft}
        onSave={onSave}
        onImportWorkflowJson={onImportWorkflowJson}
        onOpenGuide={() => setGuideOpen(true)}
      />

      {validationBanner && (
        <div className="px-4 py-2 bg-nx-raised border-b border-nx-line flex items-center justify-between text-xs text-nx-ink">
          <span className="inline-flex items-center gap-2 font-medium">
            <GitBranch className="w-3.5 h-3.5 text-success" />
            {validationBanner}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            onClick={() => setValidationBanner(null)}
            aria-label={t("crmWorkflows.pipelinesPage.dismissBannerLabel")}
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <CrmWorkflowCanvas2D
            stages={activeStages}
            transitions={transitions}
            selectedStageKey={selectedStageKey}
            selectedTransitionId={selectedTransitionId}
            viewMode={viewMode}
            zoom={zoom}
            crmCustomFields={crmCustomFields}
            onZoomChange={setZoom}
            onSelectStage={setSelectedStageKey}
            onSelectTransition={setSelectedTransitionId}
            onNodeMove={onNodeMove}
            onTransitionChange={onTransitionChange}
            onOpenAddStage={onOpenAddStage}
            onOpenAddTransition={onOpenAddTransition}
            onOpenRuleForStage={onOpenRuleForStage}
            onValidateRules={onValidateRules}
            onApplyLayoutPositions={onApplyLayoutPositions}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={onUndo}
            onRedo={onRedo}
          />
        </div>
        <CrmWorkflowInspectorPanel
          activeEntity={activeEntity}
          stages={activeStages}
          transitions={transitions}
          selectedStage={selectedStage}
          selectedTransition={selectedTransition}
          crmCustomFields={crmCustomFields}
          openRuleCatalogSignal={openRuleCatalogSignal}
          onStageChange={onStageChange}
          onToggleAllowAnyTransition={onToggleAllowAnyTransition}
          onMoveOrder={onMoveOrder}
          onRemoveStage={onRemoveStage}
          onReplaceStage={onReplaceStage}
          onTransitionChange={onTransitionChange}
          onDeleteTransition={onDeleteTransition}
          onSelectTransition={setSelectedTransitionId}
          onCreateTransition={(from, to) => onOpenAddTransition(from, to)}
          onAddCrmCustomField={onAddCrmCustomField}
        />
      </div>
      <CrmSmartGuideModal open={guideOpen} onOpenChange={setGuideOpen} isRtl={isAr} />
    </div>
  );

  return typeof document !== "undefined" && document.body
    ? createPortal(studioElement, document.body)
    : studioElement;
}
