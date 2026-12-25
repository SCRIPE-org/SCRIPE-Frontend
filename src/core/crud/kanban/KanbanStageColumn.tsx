"use client";

import React, { memo, useMemo, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { ChevronsRight, Plus } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanStageColumnHeader } from "./KanbanStageColumnHeader";
import { KanbanStageColumnList } from "./KanbanStageColumnList";
import { resolveKanbanDropStateClasses } from "./kanbanStageStyleUtils";
import type { WorkflowKanbanStageConfig, DropEvaluationResult, CardDensity } from "./types";
import type { CrudColumn } from "../crud-columns-actions";

export interface KanbanStageColumnProps<TItem = any> {
  stage: WorkflowKanbanStageConfig<any>;
  items: TItem[];
  activeItem: any | null;
  activeStageKey: string | null;
  isOverStage?: boolean;
  droppableId?: string;
  droppableData?: Record<string, any>;
  evaluateDropTarget?: (item: any, targetStageKey: string) => DropEvaluationResult;
  cardDensity?: CardDensity;
  virtualizationThreshold?: number;
  disabled?: boolean;
  renderCard?: (item: any, actions: React.ReactNode, index: number) => React.ReactNode;
  renderActionButtons?: (item: any) => React.ReactNode;
  renderStageHeaderExtra?: (stage: WorkflowKanbanStageConfig<any>, items: any[]) => React.ReactNode;
  renderStageActions?: (stage: WorkflowKanbanStageConfig<any>, items: any[]) => React.ReactNode;
  onAddItemToStage?: (stageKey: string) => void;
  addItemLabel?: React.ReactNode;
  stages?: WorkflowKanbanStageConfig<any>[];
  selectedIdSet?: Set<string>;
  onToggleSelectItem?: (id: string, selected: boolean) => void;
  pendingMoveIdSet?: Set<string>;
  enableKeyboardMove?: boolean;
  onMoveToStage?: (item: any, targetStageKey: string) => void;
  columns?: CrudColumn<any>[];
  getItemDisplayName?: (item: any) => string;
  emptyLabel?: string;
}

export const KanbanStageColumn = memo(function KanbanStageColumn({
  stage,
  items,
  activeItem,
  activeStageKey,
  isOverStage = false,
  droppableId,
  droppableData,
  evaluateDropTarget,
  cardDensity = "standard",
  virtualizationThreshold = 25,
  disabled = false,
  renderCard,
  renderActionButtons,
  renderStageHeaderExtra,
  renderStageActions,
  onAddItemToStage,
  addItemLabel,
  stages,
  selectedIdSet,
  onToggleSelectItem,
  pendingMoveIdSet,
  enableKeyboardMove = true,
  onMoveToStage,
  columns,
  getItemDisplayName,
  emptyLabel,
}: KanbanStageColumnProps) {
  const { t } = useCrudI18n();
  const resolvedEmptyLabel = emptyLabel || t("crud.kanban.noItems", { defaultValue: "No items" });
  const [isCollapsed, setIsCollapsed] = useState(stage.isCollapsed ?? false);

  const { setNodeRef, isOver } = useDroppable({
    id: droppableId || stage.stageKey,
    data: droppableData || { type: "column", stageKey: stage.stageKey },
    disabled,
  });

  const isActiveSourceStage = activeStageKey === stage.stageKey;
  const isColumnHovered = (isOver || Boolean(isOverStage)) && !isActiveSourceStage;
  const itemIds = useMemo(() => items.map((i: any) => String(i?.id)), [items]);

  const { stageKey } = stage;
  const evalResult = useMemo<DropEvaluationResult | null>(() => {
    if (!activeItem) return null;
    if (activeStageKey === stageKey) {
      return {
        state: "allowed_instant",
        badgeText: t("crud.kanban.currentStage", { defaultValue: "Current Stage" }),
      };
    }
    if (evaluateDropTarget) return evaluateDropTarget(activeItem, stageKey);
    return {
      state: "allowed_instant",
      badgeText: t("crud.kanban.moveHere", { defaultValue: "Move Here" }),
    };
  }, [activeItem, activeStageKey, stageKey, evaluateDropTarget, t]);

  const dropStateClasses = resolveKanbanDropStateClasses(
    Boolean(activeItem),
    isActiveSourceStage,
    evalResult,
    isColumnHovered,
  );

  return (
    <div
      ref={setNodeRef}
      data-testid={`kanban-column-${stage.stageKey}`}
      data-stage-key={stage.stageKey}
      data-over-stage={isColumnHovered ? "true" : "false"}
      data-drop-status={evalResult?.state ?? "idle"}
      className={cn(
        "flex flex-col rounded-nx-lg border transition-colors duration-nx-micro motion-reduce:transition-none shrink-0",
        isCollapsed
          ? "w-14 min-h-[220px]"
          : "flex-1 w-[256px] min-w-[256px] max-w-[440px] min-h-[220px]",
        dropStateClasses,
        stage.columnClass,
      )}
    >
      <KanbanStageColumnHeader
        stage={stage}
        items={items}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
        hasActiveItem={Boolean(activeItem)}
        evalResult={evalResult}
        disabled={disabled}
        onAddItemToStage={onAddItemToStage}
        renderStageActions={renderStageActions}
        renderStageHeaderExtra={renderStageHeaderExtra}
      />

      {isCollapsed ? (
        <button
          type="button"
          aria-expanded="false"
          aria-label={t("crud.kanban.collapsedStageRail", {
            label: stage.label,
            count: items.length,
            defaultValue: `${stage.label} (${items.length} items) — expand column`,
          })}
          title={stage.label}
          data-testid={`kanban-collapsed-rail-${stage.stageKey}`}
          onClick={() => setIsCollapsed(false)}
          className="flex flex-1 w-full cursor-pointer flex-col items-center gap-3 py-3 px-1 text-nx-ink-2 hover:bg-nx-hover focus-visible:outline-none focus-visible:shadow-nx-focus rounded-b-nx-lg transition-colors duration-nx-micro motion-reduce:transition-none select-none"
        >
          <ChevronsRight
            className="size-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
            aria-hidden="true"
          />
          <span className="rounded-full border border-nx-line bg-nx-raised px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-nx-ink-2">
            {items.length}
          </span>
          <span className="text-xs font-semibold text-nx-ink-2 ltr:tracking-wide ltr:[writing-mode:vertical-rl] ltr:rotate-180 ltr:truncate ltr:max-h-48 rtl:[writing-mode:horizontal-tb] rtl:rotate-0 rtl:w-full rtl:px-0.5 rtl:text-center rtl:text-[11px] rtl:leading-tight rtl:break-words">
            {stage.label}
          </span>
        </button>
      ) : (
        <>
          <KanbanStageColumnList
            stage={stage}
            items={items}
            itemIds={itemIds}
            activeItem={activeItem}
            isActiveSourceStage={isActiveSourceStage}
            isColumnHovered={isColumnHovered}
            evalResult={evalResult}
            cardDensity={cardDensity}
            virtualizationThreshold={virtualizationThreshold}
            disabled={disabled}
            resolvedEmptyLabel={resolvedEmptyLabel}
            stages={stages}
            evaluateDropTarget={evaluateDropTarget}
            selectedIdSet={selectedIdSet}
            onToggleSelectItem={onToggleSelectItem}
            pendingMoveIdSet={pendingMoveIdSet}
            enableKeyboardMove={enableKeyboardMove}
            onMoveToStage={onMoveToStage}
            renderCard={renderCard}
            renderActionButtons={renderActionButtons}
            columns={columns}
            getItemDisplayName={getItemDisplayName}
          />

          {!disabled && onAddItemToStage && (
            <div className="mt-auto p-2 pt-0.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid={`kanban-stage-add-btn-${stage.stageKey}`}
                className="h-9 w-full justify-center gap-1.5 rounded-nx-control border border-dashed [border-color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-transparent text-xs font-medium text-nx-ink-2 hover:border-nx-line-hi hover:bg-nx-hover hover:text-nx-ink"
                onClick={() => onAddItemToStage(stage.stageKey)}
              >
                <Plus className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {addItemLabel || t("crud.kanban.addItem", { defaultValue: "Add item" })}
                </span>
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}) as <TItem = any>(props: KanbanStageColumnProps<TItem>) => React.ReactElement | null;
