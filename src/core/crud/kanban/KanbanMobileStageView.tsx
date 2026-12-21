"use client";

import React, { memo, useState } from "react";
import { Button } from "@core/ui/button";
import { Plus } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanMobileStageCard } from "./KanbanMobileStageCard";
import { KanbanMoveStageSheet } from "./KanbanMoveStageSheet";
import { KanbanMobileStageHeader, KanbanStagePickerSheet } from "./KanbanStagePickerSheet";
import { KanbanBoardStatusBar } from "./GenericWorkflowKanbanToolbar";
import type { CrudColumn } from "../crud-columns-actions";
import { UNASSIGNED_STAGE_KEY } from "./kanbanStateHelpers";
import type { CardDensity, DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";

export interface KanbanMobileStageViewProps<TItem = any> {
  stages: WorkflowKanbanStageConfig<TItem>[];
  stageItemsMap: Map<string, TItem[]>;
  itemCount: number;
  cardDensity: CardDensity;
  disabled?: boolean;
  evaluateDropTarget?: (item: TItem, targetStageKey: string) => DropEvaluationResult;
  onMoveToStage?: (item: TItem, targetStageKey: string) => void;
  renderCard?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  renderActionButtons?: (item: TItem) => React.ReactNode;
  onAddItemToStage?: (stageKey: string) => void;
  addItemLabel?: React.ReactNode;
  selectedIdSet?: Set<string>;
  onToggleSelectItem?: (id: string, selected: boolean) => void;
  pendingMoveIdSet?: Set<string>;
  enableKeyboardMove?: boolean;
  columns?: CrudColumn<TItem>[];
  getItemDisplayName?: (item: TItem) => string;
  emptyLabel: string;
  itemLabel?: { singular?: string; plural?: string };
}

/** Mobile `< md` single-stage Kanban navigator with stage picker and Move-to-stage bottom sheets. */
export const KanbanMobileStageView = memo(function KanbanMobileStageView({
  stages,
  stageItemsMap,
  itemCount,
  cardDensity,
  disabled = false,
  evaluateDropTarget,
  onMoveToStage,
  renderCard,
  renderActionButtons,
  onAddItemToStage,
  addItemLabel,
  selectedIdSet,
  onToggleSelectItem,
  pendingMoveIdSet,
  enableKeyboardMove = true,
  columns,
  getItemDisplayName,
  emptyLabel,
  itemLabel,
}: KanbanMobileStageViewProps) {
  const { t } = useCrudI18n();
  const [selectedStageKey, setSelectedStageKey] = useState<string>(stages[0]?.stageKey ?? "");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [moveTargetItem, setMoveTargetItem] = useState<any | null>(null);

  const matchedIndex = stages.findIndex((s) => s.stageKey === selectedStageKey);
  const activeIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const activeStage = stages[activeIndex];

  if (!activeStage) return null;

  const activeItems = stageItemsMap.get(activeStage.stageKey) ?? [];
  const densityClasses =
    cardDensity === "compact"
      ? "p-2.5 gap-1.5 text-xs"
      : cardDensity === "comfortable"
        ? "p-4 gap-3 text-sm"
        : "p-3 gap-2 text-sm";

  return (
    <div
      data-testid="kanban-mobile-stage-view"
      data-active-stage={activeStage.stageKey}
      className="flex flex-col gap-3"
    >
      <KanbanMobileStageHeader
        activeStage={activeStage}
        activeItems={activeItems}
        activeIndex={activeIndex}
        totalStages={stages.length}
        onPrev={() => {
          const prev = stages[activeIndex - 1];
          if (prev) setSelectedStageKey(prev.stageKey);
        }}
        onNext={() => {
          const next = stages[activeIndex + 1];
          if (next) setSelectedStageKey(next.stageKey);
        }}
        onOpenPicker={() => setIsPickerOpen(true)}
      />

      {activeItems.length === 0 ? (
        <div
          data-testid={`kanban-mobile-empty-${activeStage.stageKey}`}
          className="flex min-h-[96px] items-center justify-center rounded-nx-lg border border-dashed [border-color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-6 text-center text-xs text-nx-ink-3"
        >
          {emptyLabel}
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {activeItems.map((row: any, idx: number) => {
            const rowId = String(row?.id ?? idx);
            const isPendingMove = Boolean(pendingMoveIdSet?.has(rowId));
            return (
              <KanbanMobileStageCard
                key={rowId}
                item={row}
                index={idx}
                densityClasses={densityClasses}
                disabled={disabled}
                isSelected={Boolean(selectedIdSet?.has(rowId))}
                isPendingMove={isPendingMove}
                canMove={
                  enableKeyboardMove &&
                  !disabled &&
                  !isPendingMove &&
                  Boolean(onMoveToStage) &&
                  stages.length > 1
                }
                onToggleSelectItem={onToggleSelectItem}
                onOpenMoveSheet={setMoveTargetItem}
                renderCard={renderCard}
                renderActionButtons={renderActionButtons}
                columns={columns}
                getItemDisplayName={getItemDisplayName}
              />
            );
          })}
        </div>
      )}

      {!disabled && onAddItemToStage && activeStage.stageKey !== UNASSIGNED_STAGE_KEY && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid={`kanban-mobile-add-btn-${activeStage.stageKey}`}
          onClick={() => onAddItemToStage(activeStage.stageKey)}
          className="h-10 w-full justify-center gap-1.5 rounded-nx-control border border-dashed [border-color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-transparent text-xs font-medium text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink"
        >
          <Plus className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{addItemLabel || t("crud.kanban.addItem", { defaultValue: "Add item" })}</span>
        </Button>
      )}

      <KanbanBoardStatusBar
        itemCount={itemCount}
        stageCount={stages.length}
        itemLabel={itemLabel}
        rightLabel={t("crud.kanban.selectStageToBrowse", {
          defaultValue: "Select a stage to browse",
        })}
      />

      <KanbanStagePickerSheet
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        stages={stages}
        stageItemsMap={stageItemsMap}
        activeStageKey={activeStage.stageKey}
        onSelectStage={setSelectedStageKey}
      />

      <KanbanMoveStageSheet
        open={Boolean(moveTargetItem)}
        onOpenChange={(open) => {
          if (!open) setMoveTargetItem(null);
        }}
        item={moveTargetItem}
        currentStageKey={activeStage.stageKey}
        stages={stages}
        evaluateDropTarget={evaluateDropTarget}
        onSelectStage={(itemToMove, targetKey) => onMoveToStage?.(itemToMove, targetKey)}
        getItemDisplayName={getItemDisplayName}
        columns={columns}
      />
    </div>
  );
}) as <TItem = any>(props: KanbanMobileStageViewProps<TItem>) => React.ReactElement | null;
