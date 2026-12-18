"use client";

import React, { useMemo } from "react";
import { DndContext } from "@dnd-kit/core";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { KanbanSkeleton } from "@core/ui/skeleton-composites";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { cn } from "@core/common/utils";
import { Inbox } from "lucide-react";
import { KanbanStageColumn } from "./KanbanStageColumn";
import { KanbanSwimlaneSection } from "./KanbanSwimlaneSection";
import { KanbanMobileStageView } from "./KanbanMobileStageView";
import { GenericWorkflowKanbanToolbar, KanbanBoardStatusBar } from "./GenericWorkflowKanbanToolbar";
import { GenericWorkflowKanbanDragOverlay } from "./GenericWorkflowKanbanDragOverlay";
import { useGenericWorkflowKanbanState, useIsMobileKanban } from "./useGenericWorkflowKanbanState";
import type { WorkflowKanbanConfig } from "./types";
import type { CrudColumn } from "../components/generic-crud-view";

export interface GenericWorkflowKanbanProps<TItem = any> {
  config: WorkflowKanbanConfig<TItem>;
  items: TItem[];
  renderRowActionButtons?: (item: TItem) => React.ReactNode;
  columns?: CrudColumn<TItem>[];
  className?: string;
  emptyState?: React.ReactNode;
  emptyLabel?: string;
  /** True while initial data is loading — renders KanbanSkeleton without `0 deals` or `"Drop here"` stages. */
  loading?: boolean;
}

/** Unified workflow-aware drag-and-drop Kanban board with swimlane, selection, quick-add, and keyboard stage move support. */
export function GenericWorkflowKanban<TItem = any>({
  config,
  items,
  renderRowActionButtons,
  columns,
  className,
  emptyState,
  emptyLabel,
  loading = false,
}: GenericWorkflowKanbanProps<TItem>) {
  const { t, direction } = useCrudI18n();
  const resolvedEmptyLabel = emptyLabel || t("crud.kanban.noItems", { defaultValue: "No items" });
  const {
    stages,
    swimlaneMode = "none",
    evaluateDropTarget,
    renderCard,
    renderStageHeaderExtra,
    renderStageActions,
    onAddItemToStage,
    addItemLabel,
    selectedIds,
    onToggleSelectItem,
    pendingMoveIds,
    enableKeyboardMove = true,
    hideToolbar = false,
    virtualizationThreshold = 25,
    errorMessage,
    onDismissError,
    isReadOnly = false,
    getItemDisplayName,
    itemLabel,
  } = config;

  const isMobile = useIsMobileKanban();

  const selectedIdSet = useMemo(() => new Set((selectedIds ?? []).map(String)), [selectedIds]);
  const pendingMoveIdSet = useMemo(
    () => new Set((pendingMoveIds ?? []).map(String)),
    [pendingMoveIds],
  );

  const state = useGenericWorkflowKanbanState(config, items);
  const activeError = errorMessage || state.localError;

  if (loading) {
    return (
      <LoadingRegion loading={true} testId="crud-kanban-loading" className={className}>
        <div dir={direction}>
          <KanbanSkeleton stages={stages} />
        </div>
      </LoadingRegion>
    );
  }

  return (
    <div dir={direction} className={cn("flex flex-col gap-3 w-full", className)}>
      <GenericWorkflowKanbanToolbar
        stageCount={stages.length}
        itemCount={items.length}
        currentDensity={state.currentDensity}
        onDensityChange={state.setCurrentDensity}
        activeError={activeError ?? null}
        hideToolbar={hideToolbar}
        onDismissError={() => {
          state.setLocalError(null);
          onDismissError?.();
        }}
      />

      {items.length === 0 && stages.length > 0 && emptyState && (
        <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-6">{emptyState}</div>
      )}

      {stages.length === 0 ? (
        <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-8">
          {emptyState || <EmptyState bare icon={Inbox} title={resolvedEmptyLabel} />}
        </div>
      ) : isMobile ? (
        <KanbanMobileStageView
          stages={stages}
          stageItemsMap={state.stageItemsMap}
          itemCount={items.length}
          cardDensity={state.currentDensity}
          disabled={isReadOnly}
          evaluateDropTarget={evaluateDropTarget}
          onMoveToStage={state.moveItemToStage}
          renderCard={renderCard}
          renderActionButtons={renderRowActionButtons}
          onAddItemToStage={onAddItemToStage}
          addItemLabel={addItemLabel}
          selectedIdSet={selectedIdSet}
          onToggleSelectItem={onToggleSelectItem}
          pendingMoveIdSet={pendingMoveIdSet}
          enableKeyboardMove={enableKeyboardMove}
          columns={columns}
          getItemDisplayName={getItemDisplayName}
          emptyLabel={resolvedEmptyLabel}
          itemLabel={itemLabel}
        />
      ) : (
        <DndContext
          sensors={state.sensors}
          collisionDetection={state.kanbanCollisionDetection}
          onDragStart={state.handleDragStart}
          onDragOver={state.handleDragOver}
          onDragEnd={state.handleDragEnd}
          onDragCancel={state.handleDragCancel}
        >
          {swimlaneMode !== "none" && state.computedSwimlanes.length > 0 ? (
            <div className="flex flex-col gap-4">
              {state.computedSwimlanes.map((swimlane) => {
                const swimlaneItems = swimlane.filter ? items.filter(swimlane.filter) : items;
                return (
                  <KanbanSwimlaneSection
                    key={swimlane.id}
                    swimlane={swimlane}
                    stages={stages}
                    items={swimlaneItems}
                    getStageKey={state.getStageKey}
                    activeItem={state.activeItem}
                    activeStageKey={state.activeStageKey}
                    overStageKey={state.overStageKey}
                    overSwimlaneKey={state.overSwimlaneKey}
                    evaluateDropTarget={evaluateDropTarget}
                    cardDensity={state.currentDensity}
                    virtualizationThreshold={virtualizationThreshold}
                    disabled={isReadOnly}
                    renderCard={renderCard}
                    renderActionButtons={renderRowActionButtons}
                    renderStageHeaderExtra={renderStageHeaderExtra}
                    renderStageActions={renderStageActions}
                    onAddItemToStage={onAddItemToStage}
                    addItemLabel={addItemLabel}
                    selectedIdSet={selectedIdSet}
                    onToggleSelectItem={onToggleSelectItem}
                    pendingMoveIdSet={pendingMoveIdSet}
                    enableKeyboardMove={enableKeyboardMove}
                    onMoveToStage={state.moveItemToStage}
                    columns={columns}
                    getItemDisplayName={getItemDisplayName}
                    emptyLabel={resolvedEmptyLabel}
                  />
                );
              })}
            </div>
          ) : (
            <div
              data-testid="kanban-desktop-board"
              className="flex items-stretch gap-3 overflow-x-auto pb-2 pt-1 min-h-[260px]"
            >
              {stages.map((stage) => (
                <KanbanStageColumn
                  key={stage.stageKey}
                  stage={stage}
                  items={state.stageItemsMap.get(stage.stageKey) || []}
                  activeItem={state.activeItem}
                  activeStageKey={state.activeStageKey}
                  isOverStage={state.overStageKey === stage.stageKey}
                  evaluateDropTarget={evaluateDropTarget}
                  cardDensity={state.currentDensity}
                  virtualizationThreshold={virtualizationThreshold}
                  disabled={isReadOnly}
                  renderCard={renderCard}
                  renderActionButtons={renderRowActionButtons}
                  renderStageHeaderExtra={renderStageHeaderExtra}
                  renderStageActions={renderStageActions}
                  onAddItemToStage={onAddItemToStage}
                  addItemLabel={addItemLabel}
                  stages={stages}
                  selectedIdSet={selectedIdSet}
                  onToggleSelectItem={onToggleSelectItem}
                  pendingMoveIdSet={pendingMoveIdSet}
                  enableKeyboardMove={enableKeyboardMove}
                  onMoveToStage={state.moveItemToStage}
                  columns={columns}
                  getItemDisplayName={getItemDisplayName}
                  emptyLabel={resolvedEmptyLabel}
                />
              ))}
            </div>
          )}

          <GenericWorkflowKanbanDragOverlay
            activeItem={state.activeItem}
            renderCard={renderCard}
            getItemDisplayName={getItemDisplayName}
            columns={columns}
          />

          <KanbanBoardStatusBar
            itemCount={items.length}
            stageCount={stages.length}
            itemLabel={itemLabel}
            rightLabel={t("crud.kanban.groupedByStage", { defaultValue: "Grouped by stage" })}
          />
        </DndContext>
      )}
    </div>
  );
}
