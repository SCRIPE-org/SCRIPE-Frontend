"use client";

import React, { memo, useMemo, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import {
  KanbanCardGripIndicator,
  KanbanCardPendingIndicator,
  KanbanCardSelectionCheckbox,
} from "./KanbanCardAffordances";
import { KanbanCardStageMoveMenu } from "./KanbanCardStageMoveMenu";
import { KanbanDefaultCardBody } from "./KanbanDefaultCardBody";
import { resolveKanbanItemTitle } from "./kanbanStageStyleUtils";
import type { CardDensity, DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";
import type { CrudColumn } from "../components/generic-crud-view";

export interface KanbanSortableCardProps<TItem = any> {
  id: string;
  item: TItem;
  stageKey: string;
  index: number;
  density?: CardDensity;
  disabled?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string, selected: boolean) => void;
  isPendingMove?: boolean;
  enableKeyboardMove?: boolean;
  stages?: WorkflowKanbanStageConfig<any>[];
  evaluateDropTarget?: (item: any, targetStageKey: string) => DropEvaluationResult;
  onMoveToStage?: (item: any, targetStageKey: string) => void;
  renderCard?: (item: any, actions: React.ReactNode, index: number) => React.ReactNode;
  renderActionButtons?: (item: any) => React.ReactNode;
  columns?: CrudColumn<any>[];
  displayName?: string;
}

export const KanbanSortableCard = memo(function KanbanSortableCard({
  id,
  item,
  stageKey,
  index,
  density = "standard",
  disabled = false,
  isSelected = false,
  onToggleSelect,
  isPendingMove = false,
  enableKeyboardMove = true,
  stages,
  evaluateDropTarget,
  onMoveToStage,
  renderCard,
  renderActionButtons,
  columns,
  displayName,
}: KanbanSortableCardProps) {
  const { t } = useCrudI18n();
  const [isMoveMenuOpen, setIsMoveMenuOpen] = useState(false);
  const effectiveDisabled = disabled || isPendingMove;

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data: { type: "card", item, stageKey, index },
    attributes: { role: "group", roleDescription: "sortable" },
    disabled: effectiveDisabled,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const actionButtons = renderActionButtons ? renderActionButtons(item) : null;
  const densityClasses =
    density === "compact"
      ? "p-2 gap-1.5 text-xs"
      : density === "comfortable"
        ? "p-4 gap-3 text-sm"
        : "p-3 gap-2 text-sm";

  const targetStages = useMemo(
    () => (stages ?? []).filter((stage) => stage.stageKey !== stageKey),
    [stages, stageKey],
  );

  const showMoveMenu =
    enableKeyboardMove && !effectiveDisabled && Boolean(onMoveToStage) && targetStages.length > 0;

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className={cn(
          "rounded-nx-md border border-dashed border-nx-line bg-nx-raised opacity-40 min-h-[80px]",
          densityClasses,
        )}
        aria-hidden="true"
      />
    );
  }

  const resolvedTitle = resolveKanbanItemTitle(
    item,
    index,
    displayName ? () => displayName : undefined,
  );

  const selectionCheckbox = onToggleSelect ? (
    <KanbanCardSelectionCheckbox
      id={id}
      resolvedTitle={resolvedTitle}
      isSelected={isSelected}
      disabled={effectiveDisabled}
      onToggleSelect={onToggleSelect}
    />
  ) : null;

  const moveMenuControl = showMoveMenu ? (
    <KanbanCardStageMoveMenu
      id={id}
      item={item}
      resolvedTitle={resolvedTitle}
      targetStages={targetStages}
      evaluateDropTarget={evaluateDropTarget}
      onMoveToStage={onMoveToStage}
      isOverlayCard={Boolean(renderCard)}
      isOpen={isMoveMenuOpen}
      onOpenChange={setIsMoveMenuOpen}
    />
  ) : null;

  const gripIndicator = !effectiveDisabled ? (
    <KanbanCardGripIndicator id={id} isSelected={isSelected} />
  ) : null;

  const pendingIndicator = isPendingMove ? <KanbanCardPendingIndicator id={id} /> : null;

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- @dnd-kit attributes apply role="group" + aria-roledescription="sortable"; Ctrl/Cmd+Click supplements Checkbox selection without wrapping interactive children in role="button".
    <div
      ref={setNodeRef}
      style={style}
      data-testid="kanban-sortable-card"
      data-selected={isSelected ? "true" : "false"}
      data-pending-move={isPendingMove ? "true" : "false"}
      aria-busy={isPendingMove ? true : undefined}
      aria-label={t("crud.kanban.dragCard", {
        name: resolvedTitle,
        defaultValue: resolvedTitle,
      })}
      onClick={(e) => {
        if (onToggleSelect && !effectiveDisabled && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          e.stopPropagation();
          onToggleSelect(id, !isSelected);
        }
      }}
      {...attributes}
      {...(!effectiveDisabled ? listeners : {})}
      onKeyDown={(e) => {
        if (onToggleSelect && !effectiveDisabled && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          onToggleSelect(id, !isSelected);
          return;
        }
        if (!effectiveDisabled && listeners?.onKeyDown) {
          (listeners.onKeyDown as React.KeyboardEventHandler<HTMLDivElement>)(e);
        }
      }}
      className={cn(
        "group relative rounded-nx-md transition-colors duration-nx-micro focus-visible:outline-none focus-visible:shadow-nx-focus",
        isPendingMove
          ? "cursor-wait opacity-70"
          : disabled
            ? "cursor-default"
            : "cursor-grab active:cursor-grabbing",
        renderCard &&
          (isSelected
            ? "border border-nx-accent-fill ring-1 ring-nx-accent rounded-nx-md"
            : "hover:ring-1 hover:ring-[color:color-mix(in_srgb,var(--nx-accent)_45%,transparent)] focus-visible:ring-1 focus-visible:ring-nx-accent"),
      )}
    >
      {renderCard ? (
        <>
          {renderCard(item, actionButtons, index)}
          {gripIndicator}
          {(selectionCheckbox || moveMenuControl || pendingIndicator) && (
            <div
              className={cn(
                "absolute top-1.5 end-1.5 z-raised flex items-center gap-1 rounded-nx-control transition-opacity duration-nx-micro motion-reduce:transition-none",
                isPendingMove || isSelected || isMoveMenuOpen
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100",
              )}
            >
              {pendingIndicator}
              {selectionCheckbox}
              {moveMenuControl}
            </div>
          )}
        </>
      ) : (
        <KanbanDefaultCardBody
          item={item}
          index={index}
          resolvedTitle={resolvedTitle}
          densityClasses={densityClasses}
          isSelected={isSelected}
          columns={columns}
          actionButtons={actionButtons}
          gripIndicator={gripIndicator}
          selectionCheckbox={selectionCheckbox}
          pendingIndicator={pendingIndicator}
          moveMenuControl={moveMenuControl}
        />
      )}
    </div>
  );
}) as <TItem = any>(props: KanbanSortableCardProps<TItem>) => React.ReactElement | null;
