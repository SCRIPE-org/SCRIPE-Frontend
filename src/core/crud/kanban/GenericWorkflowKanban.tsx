"use client";

import React, { useCallback, useMemo } from "react";
import { DndContext, type Active, type Over } from "@dnd-kit/core";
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
import { resolveKanbanItemTitle } from "./kanbanStageStyleUtils";
import { extractTargetStageKey, UNASSIGNED_STAGE_KEY } from "./kanbanStateHelpers";
import type { DropEvaluationResult, WorkflowKanbanConfig } from "./types";
import type { CrudColumn } from "../crud-columns-actions";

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
  const hasUnassignedItems = (state.stageItemsMap.get(UNASSIGNED_STAGE_KEY)?.length ?? 0) > 0;
  const effectiveStages = useMemo(
    () =>
      hasUnassignedItems && !stages.some((stage) => stage.stageKey === UNASSIGNED_STAGE_KEY)
        ? [
            ...stages,
            {
              stageKey: UNASSIGNED_STAGE_KEY,
              label: t("crud.kanban.unassigned", { defaultValue: "Unassigned" }),
              category: "todo" as const,
            },
          ]
        : stages,
    [hasUnassignedItems, stages, t],
  );
  const resolvedEvaluateDropTarget = useCallback(
    (item: TItem, targetStageKey: string): DropEvaluationResult => {
      if (targetStageKey === UNASSIGNED_STAGE_KEY) {
        return {
          state: "blocked",
          reason: t("crud.kanban.cannotMoveToUnassigned", {
            defaultValue: "Choose a workflow stage.",
          }),
        };
      }
      return evaluateDropTarget
        ? evaluateDropTarget(item, targetStageKey)
        : { state: "allowed_instant" };
    },
    [evaluateDropTarget, t],
  );

  const accessibilityConfig = useMemo(() => {
    const getCardLabel = (active: Active): string => {
      const idx = items.findIndex(
        (item, i) => String((item as any)?.id ?? i) === String(active.id),
      );
      const matched = idx >= 0 ? items[idx] : undefined;
      if (!matched) return String(active.id);
      return resolveKanbanItemTitle(matched, idx, getItemDisplayName);
    };
    const getStageLabel = (over: Over | null): string | null => {
      const stageKey = extractTargetStageKey(over, stages);
      if (!stageKey) return null;
      return stages.find((stage) => stage.stageKey === stageKey)?.label ?? stageKey;
    };

    return {
      screenReaderInstructions: {
        draggable: t("crud.kanban.dndInstructions", {
          defaultValue:
            "To pick up a card, press Space or Enter. While dragging, use arrow keys to move across stages. Press Space or Enter to drop, or Escape to cancel.",
        }),
      },
      announcements: {
        onDragStart: ({ active }: { active: Active }) =>
          t("crud.kanban.dndPickedUp", {
            name: getCardLabel(active),
            defaultValue: `Picked up ${getCardLabel(active)}.`,
          }),
        onDragOver: ({ active, over }: { active: Active; over: Over | null }) => {
          const stage = getStageLabel(over);
          if (!stage) return undefined;
          return t("crud.kanban.dndOverStage", {
            name: getCardLabel(active),
            stage,
            defaultValue: `${getCardLabel(active)} is over ${stage}.`,
          });
        },
        onDragEnd: ({ active, over }: { active: Active; over: Over | null }) => {
          const stage = getStageLabel(over);
          const name = getCardLabel(active);
          if (!stage) {
            return t("crud.kanban.dndDroppedSame", {
              name,
              defaultValue: `Dropped ${name}.`,
            });
          }
          return t("crud.kanban.dndDropped", {
            name,
            stage,
            defaultValue: `Dropped ${name} in ${stage}.`,
          });
        },
        onDragCancel: ({ active }: { active: Active }) =>
          t("crud.kanban.dndCancelled", {
            name: getCardLabel(active),
            defaultValue: `Cancelled moving ${getCardLabel(active)}.`,
          }),
      },
    };
  }, [getItemDisplayName, items, stages, t]);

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
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="kanban-wip-announcement"
        className="sr-only"
      >
        {state.wipAnnouncement ?? ""}
      </div>

      <GenericWorkflowKanbanToolbar
        stageCount={effectiveStages.length}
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

      {items.length === 0 && effectiveStages.length > 0 && emptyState && (
        <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-6">{emptyState}</div>
      )}

      {effectiveStages.length === 0 ? (
        <div className="rounded-nx-lg border border-nx-line bg-nx-surface p-8">
          {emptyState || <EmptyState bare icon={Inbox} title={resolvedEmptyLabel} />}
        </div>
      ) : isMobile ? (
        <KanbanMobileStageView
          stages={effectiveStages}
          stageItemsMap={state.stageItemsMap}
          itemCount={items.length}
          cardDensity={state.currentDensity}
          disabled={isReadOnly}
          evaluateDropTarget={resolvedEvaluateDropTarget}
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
          accessibility={accessibilityConfig}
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
                    stages={effectiveStages}
                    items={swimlaneItems}
                    getStageKey={state.getStageKey}
                    activeItem={state.activeItem}
                    activeStageKey={state.activeStageKey}
                    overStageKey={state.overStageKey}
                    overSwimlaneKey={state.overSwimlaneKey}
                    evaluateDropTarget={resolvedEvaluateDropTarget}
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
              {effectiveStages.map((stage) => (
                <KanbanStageColumn
                  key={stage.stageKey}
                  stage={stage}
                  items={state.stageItemsMap.get(stage.stageKey) || []}
                  activeItem={state.activeItem}
                  activeStageKey={state.activeStageKey}
                  isOverStage={state.overStageKey === stage.stageKey}
                  evaluateDropTarget={resolvedEvaluateDropTarget}
                  cardDensity={state.currentDensity}
                  virtualizationThreshold={virtualizationThreshold}
                  disabled={isReadOnly}
                  renderCard={renderCard}
                  renderActionButtons={renderRowActionButtons}
                  renderStageHeaderExtra={renderStageHeaderExtra}
                  renderStageActions={renderStageActions}
                  onAddItemToStage={
                    stage.stageKey === UNASSIGNED_STAGE_KEY ? undefined : onAddItemToStage
                  }
                  addItemLabel={addItemLabel}
                  stages={effectiveStages}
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
            stageCount={effectiveStages.length}
            itemLabel={itemLabel}
            rightLabel={t("crud.kanban.groupedByStage", { defaultValue: "Grouped by stage" })}
          />
        </DndContext>
      )}
    </div>
  );
}
