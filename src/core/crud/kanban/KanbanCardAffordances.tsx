"use client";

import React, { memo } from "react";
import { Checkbox } from "@core/ui/checkbox";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { cn } from "@core/common/utils";
import { GripVertical } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { resolveKanbanStageDotClass } from "./kanbanStageStyleUtils";
import type { WorkflowKanbanStageConfig } from "./types";

/** Renders a stage's calibrated color dot honoring `customColorHex`, `swatchClass`, or category tokens. */
export const KanbanStageDot = memo(function KanbanStageDot({
  stage,
  size = "md",
}: {
  stage: Pick<
    WorkflowKanbanStageConfig<any>,
    "customColorHex" | "swatchClass" | "colorClass" | "category"
  >;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "sm" ? "size-2" : "size-2.5";
  if (stage.customColorHex) {
    return (
      <span
        aria-hidden="true"
        className={cn("rounded-full shrink-0", sizeClass)}
        style={{ backgroundColor: stage.customColorHex }}
      />
    );
  }
  const dotClass = resolveKanbanStageDotClass(
    stage.swatchClass,
    stage.colorClass,
    stage.category
  );
  return <span aria-hidden="true" className={cn("rounded-full shrink-0", sizeClass, dotClass)} />;
});

export interface KanbanCardSelectionCheckboxProps {
  id: string;
  resolvedTitle: string;
  isSelected: boolean;
  disabled: boolean;
  onToggleSelect: (id: string, selected: boolean) => void;
}

/** Stop-propagated card selection checkbox safe inside sortable drag surfaces. */
export const KanbanCardSelectionCheckbox = memo(function KanbanCardSelectionCheckbox({
  id,
  resolvedTitle,
  isSelected,
  disabled,
  onToggleSelect,
}: KanbanCardSelectionCheckboxProps) {
  const { t } = useCrudI18n();
  return (
    <Checkbox
      checked={isSelected}
      disabled={disabled}
      data-testid={`kanban-card-select-${id}`}
      aria-label={t("crud.kanban.selectCard", {
        name: resolvedTitle,
        defaultValue: `Select ${resolvedTitle}`,
      })}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") e.stopPropagation();
      }}
      onCheckedChange={(checked) => onToggleSelect(id, Boolean(checked))}
    />
  );
});

/** Visual-only drag-grip edge indicator revealed on hover, focus, or selection. */
export const KanbanCardGripIndicator = memo(function KanbanCardGripIndicator({
  id,
  isSelected,
}: {
  id: string;
  isSelected: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      data-testid={`kanban-card-grip-${id}`}
      className={cn(
        "pointer-events-none absolute -start-1.5 top-1/2 -translate-y-1/2 z-raised flex items-center justify-center rounded-nx-sm border bg-nx-surface py-0.5 transition-opacity duration-nx-micro motion-reduce:transition-none",
        isSelected
          ? "opacity-100 border-nx-accent-fill text-nx-accent"
          : "opacity-0 border-nx-line text-nx-ink-3 group-hover:opacity-100 group-focus-within:opacity-100"
      )}
    >
      <GripVertical className="size-3.5" aria-hidden="true" />
    </span>
  );
});

/** Quiet inline spinner indicator shown while a stage transition is pending. */
export const KanbanCardPendingIndicator = memo(function KanbanCardPendingIndicator({
  id,
}: {
  id: string;
}) {
  const { t } = useCrudI18n();
  const label = t("crud.kanban.movingCard", { defaultValue: "Updating stage" });
  return (
    <span
      data-testid={`kanban-card-pending-${id}`}
      className="inline-flex items-center gap-1 text-nx-accent shrink-0"
      title={label}
    >
      <LoadingSpinner size="inline" className="text-nx-accent" />
      <span className="sr-only">{label}</span>
    </span>
  );
});
