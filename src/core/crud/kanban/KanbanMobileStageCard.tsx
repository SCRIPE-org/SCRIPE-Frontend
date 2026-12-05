"use client";

import React, { memo } from "react";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { ArrowLeftRight } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanCardPendingIndicator, KanbanCardSelectionCheckbox } from "./KanbanCardAffordances";
import { KanbanDefaultCardBody } from "./KanbanDefaultCardBody";
import { resolveKanbanItemTitle } from "./kanbanStageStyleUtils";
import type { CrudColumn } from "../components/generic-crud-view";

export interface KanbanMobileStageCardProps<TItem = any> {
  item: TItem;
  index: number;
  densityClasses: string;
  disabled: boolean;
  isSelected: boolean;
  isPendingMove: boolean;
  canMove: boolean;
  onToggleSelectItem?: (id: string, selected: boolean) => void;
  onOpenMoveSheet: (item: TItem) => void;
  renderCard?: (item: TItem, actions: React.ReactNode, index: number) => React.ReactNode;
  renderActionButtons?: (item: TItem) => React.ReactNode;
  columns?: CrudColumn<TItem>[];
  getItemDisplayName?: (item: TItem) => string;
}

/** Full-width touch-friendly Kanban card for mobile single-stage navigation with Move-to-stage trigger. */
export const KanbanMobileStageCard = memo(function KanbanMobileStageCard({
  item,
  index,
  densityClasses,
  disabled,
  isSelected,
  isPendingMove,
  canMove,
  onToggleSelectItem,
  onOpenMoveSheet,
  renderCard,
  renderActionButtons,
  columns,
  getItemDisplayName,
}: KanbanMobileStageCardProps) {
  const { t } = useCrudI18n();
  const rowId = String((item as any)?.id ?? index);
  const resolvedTitle = resolveKanbanItemTitle(item, index, getItemDisplayName);
  const effectiveDisabled = disabled || isPendingMove;
  const actionButtons = renderActionButtons ? renderActionButtons(item) : null;

  const selectionCheckbox = onToggleSelectItem ? (
    <KanbanCardSelectionCheckbox
      id={rowId}
      resolvedTitle={resolvedTitle}
      isSelected={isSelected}
      disabled={effectiveDisabled}
      onToggleSelect={onToggleSelectItem}
    />
  ) : null;
  const pendingIndicator = isPendingMove ? <KanbanCardPendingIndicator id={rowId} /> : null;
  const moveTrigger = canMove ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-testid={`kanban-mobile-move-trigger-${rowId}`}
      aria-label={t("crud.kanban.moveToStage", {
        name: resolvedTitle,
        defaultValue: `Move ${resolvedTitle} to stage`,
      })}
      title={t("crud.kanban.moveToStageLabel", { defaultValue: "Move to stage" })}
      onClick={(e) => {
        e.stopPropagation();
        onOpenMoveSheet(item);
      }}
      className={cn(
        "h-8 w-8 p-0 text-nx-ink-3 hover:text-nx-ink",
        renderCard && "rounded-nx-control border border-nx-line bg-nx-surface",
      )}
    >
      <ArrowLeftRight className="size-3.5" aria-hidden="true" />
    </Button>
  ) : null;

  const hasOverlayControls = Boolean(pendingIndicator || selectionCheckbox || moveTrigger);
  const overlayCount = [pendingIndicator, selectionCheckbox, moveTrigger].filter(Boolean).length;
  const headerClearanceClass =
    overlayCount >= 3
      ? "[&>*>*:first-child]:pe-24"
      : overlayCount === 2
        ? "[&>*>*:first-child]:pe-16"
        : overlayCount === 1
          ? "[&>*>*:first-child]:pe-11"
          : undefined;

  return (
    <div
      data-testid="kanban-mobile-card"
      data-selected={isSelected ? "true" : "false"}
      data-pending-move={isPendingMove ? "true" : "false"}
      className={cn(
        "relative rounded-nx-md",
        isPendingMove && "opacity-70",
        isSelected && renderCard && "border border-nx-accent-fill ring-1 ring-nx-accent",
      )}
    >
      {renderCard ? (
        <div
          data-testid="kanban-mobile-custom-card-wrap"
          className={cn("relative", headerClearanceClass)}
        >
          {renderCard(item, actionButtons, index)}
          {hasOverlayControls && (
            <div className="absolute top-2 end-2 z-raised flex items-center gap-1">
              {pendingIndicator}
              {selectionCheckbox}
              {moveTrigger}
            </div>
          )}
        </div>
      ) : (
        <KanbanDefaultCardBody
          item={item}
          index={index}
          resolvedTitle={resolvedTitle}
          densityClasses={densityClasses}
          isSelected={isSelected}
          columns={columns}
          actionButtons={actionButtons}
          gripIndicator={null}
          selectionCheckbox={selectionCheckbox}
          pendingIndicator={pendingIndicator}
          moveMenuControl={moveTrigger}
        />
      )}
    </div>
  );
}) as <TItem = any>(props: KanbanMobileStageCardProps<TItem>) => React.ReactElement | null;
