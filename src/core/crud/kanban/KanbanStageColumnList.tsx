"use client";

import React, { memo, useCallback, useRef } from "react";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@core/common/utils";
import { AlertCircle, ArrowDownToLine, Lock } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanSortableCard } from "./KanbanSortableCard";
import { resolveDropEvaluationBadgeLabel } from "./kanbanStageStyleUtils";
import type { CardDensity, DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";
import type { CrudColumn } from "../components/generic-crud-view";

export interface KanbanStageColumnListProps<TItem = any> {
  stage: WorkflowKanbanStageConfig<any>;
  items: TItem[];
  itemIds: string[];
  activeItem: any | null;
  isActiveSourceStage: boolean;
  isColumnHovered: boolean;
  evalResult: DropEvaluationResult | null;
  cardDensity: CardDensity;
  virtualizationThreshold: number;
  disabled: boolean;
  resolvedEmptyLabel: string;
  stages?: WorkflowKanbanStageConfig<any>[];
  evaluateDropTarget?: (item: any, targetStageKey: string) => DropEvaluationResult;
  selectedIdSet?: Set<string>;
  onToggleSelectItem?: (id: string, selected: boolean) => void;
  pendingMoveIdSet?: Set<string>;
  enableKeyboardMove: boolean;
  onMoveToStage?: (item: any, targetStageKey: string) => void;
  renderCard?: (item: any, actions: React.ReactNode, index: number) => React.ReactNode;
  renderActionButtons?: (item: any) => React.ReactNode;
  columns?: CrudColumn<any>[];
  getItemDisplayName?: (item: any) => string;
}

/** Scrollable, optionally virtualized card list and drag-drop target slot inside a Kanban column. */
export const KanbanStageColumnList = memo(function KanbanStageColumnList({
  stage,
  items,
  itemIds,
  activeItem,
  isActiveSourceStage,
  isColumnHovered,
  evalResult,
  cardDensity,
  virtualizationThreshold,
  disabled,
  resolvedEmptyLabel,
  stages,
  evaluateDropTarget,
  selectedIdSet,
  onToggleSelectItem,
  pendingMoveIdSet,
  enableKeyboardMove,
  onMoveToStage,
  renderCard,
  renderActionButtons,
  columns,
  getItemDisplayName,
}: KanbanStageColumnListProps) {
  const { t } = useCrudI18n();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isVirtual = items.length > virtualizationThreshold;
  const estimatedCardSize =
    cardDensity === "compact" ? 76 : cardDensity === "comfortable" ? 128 : 96;

  const getCardKey = useCallback((index: number) => itemIds[index], [itemIds]);
  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getItemKey: getCardKey,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => estimatedCardSize,
    overscan: 4,
    enabled: isVirtual,
  });

  const DropIcon =
    evalResult?.state === "blocked"
      ? Lock
      : evalResult?.state === "allowed_screen_required"
        ? AlertCircle
        : ArrowDownToLine;

  const showPassiveDropHint =
    Boolean(activeItem) &&
    !isActiveSourceStage &&
    !isColumnHovered &&
    evalResult?.state !== "blocked" &&
    items.length > 0;

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto p-2.5 space-y-2.5 min-h-[88px] max-h-[calc(100dvh-280px)]"
    >
      {isColumnHovered && activeItem && evalResult && (
        <div
          data-testid={`kanban-drop-slot-${stage.stageKey}`}
          className={cn(
            "w-full rounded-nx-md border-2 border-dashed p-3 text-center text-xs font-semibold transition-colors select-none mb-1 flex flex-col items-center justify-center gap-1",
            evalResult.state === "blocked"
              ? "border-destructive/60 bg-destructive/10 text-destructive"
              : evalResult.state === "allowed_screen_required"
                ? "border-warning-strong/60 bg-warning/10 text-nx-warning-strong"
                : "border-nx-accent bg-nx-accent-wash text-nx-accent",
          )}
        >
          <DropIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>{resolveDropEvaluationBadgeLabel(evalResult, t)}</span>
        </div>
      )}

      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        {items.length === 0 ? (
          !isColumnHovered && (
            <div
              data-testid={`kanban-empty-lane-${stage.stageKey}`}
              className={cn(
                "flex flex-col items-center justify-center p-3 text-center text-xs text-nx-ink-3 gap-1",
                "border border-dashed [border-color:color-mix(in_srgb,var(--nx-line)_60%,transparent)] rounded-nx-md min-h-[72px]",
              )}
            >
              {!disabled && (
                <ArrowDownToLine className="size-4 shrink-0 text-nx-ink-3" aria-hidden="true" />
              )}
              <span>
                {disabled
                  ? resolvedEmptyLabel
                  : t("crud.kanban.dropHere", { defaultValue: "Drop here" })}
              </span>
            </div>
          )
        ) : isVirtual ? (
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const row = items[virtualRow.index];
              if (!row) return null;
              const rowId = String((row as any)?.id);
              return (
                <div
                  key={rowId}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    insetInlineStart: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="pb-2"
                >
                  <KanbanSortableCard
                    id={rowId}
                    item={row}
                    stageKey={stage.stageKey}
                    index={virtualRow.index}
                    density={cardDensity}
                    disabled={disabled}
                    isSelected={Boolean(selectedIdSet?.has(rowId))}
                    onToggleSelect={onToggleSelectItem}
                    isPendingMove={Boolean(pendingMoveIdSet?.has(rowId))}
                    enableKeyboardMove={enableKeyboardMove}
                    stages={stages}
                    evaluateDropTarget={evaluateDropTarget}
                    onMoveToStage={onMoveToStage}
                    renderCard={renderCard}
                    renderActionButtons={renderActionButtons}
                    columns={columns}
                    displayName={getItemDisplayName?.(row)}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          items.map((row: any, idx) => {
            const rowId = String(row?.id);
            return (
              <KanbanSortableCard
                key={rowId}
                id={rowId}
                item={row}
                stageKey={stage.stageKey}
                index={idx}
                density={cardDensity}
                disabled={disabled}
                isSelected={Boolean(selectedIdSet?.has(rowId))}
                onToggleSelect={onToggleSelectItem}
                isPendingMove={Boolean(pendingMoveIdSet?.has(rowId))}
                enableKeyboardMove={enableKeyboardMove}
                stages={stages}
                evaluateDropTarget={evaluateDropTarget}
                onMoveToStage={onMoveToStage}
                renderCard={renderCard}
                renderActionButtons={renderActionButtons}
                columns={columns}
                displayName={getItemDisplayName?.(row)}
              />
            );
          })
        )}
      </SortableContext>

      {showPassiveDropHint && (
        <div
          aria-hidden="true"
          className="flex flex-col items-center justify-center gap-1 rounded-nx-md border border-dashed border-nx-line-hi bg-nx-raised p-4 text-center text-xs font-medium text-nx-ink-3 select-none"
        >
          <ArrowDownToLine className="size-4 shrink-0" aria-hidden="true" />
          <span>{t("crud.kanban.dropHere", { defaultValue: "Drop here" })}</span>
        </div>
      )}
    </div>
  );
}) as <TItem = any>(props: KanbanStageColumnListProps<TItem>) => React.ReactElement | null;
