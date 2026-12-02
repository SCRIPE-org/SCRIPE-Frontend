"use client";

import React from "react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { AlertCircle, ChevronDown, ChevronRight, Lock, Plus, Sparkles } from "lucide-react";
import { KanbanStageDot } from "./KanbanCardAffordances";
import { resolveDropEvaluationBadgeLabel } from "./kanbanStageStyleUtils";
import type { DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";

interface KanbanStageColumnHeaderProps<TItem = any> {
  stage: WorkflowKanbanStageConfig<TItem>;
  items: TItem[];
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  hasActiveItem: boolean;
  evalResult: DropEvaluationResult | null;
  disabled?: boolean;
  onAddItemToStage?: (stageKey: string) => void;
  renderStageActions?: (
    stage: WorkflowKanbanStageConfig<TItem>,
    items: TItem[]
  ) => React.ReactNode;
  renderStageHeaderExtra?: (
    stage: WorkflowKanbanStageConfig<TItem>,
    items: TItem[]
  ) => React.ReactNode;
}

/** Header bar for a workflow Kanban column including WIP count, stage actions, quick-add, and collapse toggle. */
export function KanbanStageColumnHeader<TItem = any>({
  stage,
  items,
  isCollapsed,
  onToggleCollapse,
  hasActiveItem,
  evalResult,
  disabled = false,
  onAddItemToStage,
  renderStageActions,
  renderStageHeaderExtra,
}: KanbanStageColumnHeaderProps<TItem>) {
  const { t } = useCrudI18n();
  const isOverWipLimit = stage.wipLimit !== undefined && items.length > stage.wipLimit;

  return (
    <div
      className={cn(
        "flex flex-col gap-1 border-b border-nx-line px-3 py-2.5 select-none",
        stage.headerClass
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <KanbanStageDot stage={stage} size="sm" />
          {stage.icon && (
            <span aria-hidden="true" className="text-nx-ink-3 shrink-0">
              {stage.icon}
            </span>
          )}
          {!isCollapsed && (
            <span className="text-[13px] font-semibold text-nx-ink truncate" title={stage.label}>
              {stage.label}
            </span>
          )}
          {!isCollapsed && (
            <Badge
              variant={isOverWipLimit ? "destructive" : "secondary"}
              className={cn(
                "rounded-full px-1.5 py-0 text-[11px] font-semibold tabular-nums shrink-0",
                !isOverWipLimit && "border-nx-line bg-nx-raised text-nx-ink-2"
              )}
              title={
                stage.wipLimit !== undefined
                  ? t("crud.kanban.wipTitle", {
                      count: items.length,
                      limit: stage.wipLimit,
                      defaultValue: `${items.length} of max ${stage.wipLimit} cards`,
                    })
                  : t("crud.kanban.cardsCount", {
                      count: items.length,
                      defaultValue: `${items.length} cards`,
                    })
              }
            >
              {items.length}
              {stage.wipLimit !== undefined && ` / ${stage.wipLimit}`}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {!isCollapsed && renderStageActions && (
            <div className="flex items-center gap-0.5 shrink-0">
              {renderStageActions(stage, items)}
            </div>
          )}

          {!isCollapsed && !disabled && onAddItemToStage && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-testid={`kanban-stage-quick-add-${stage.stageKey}`}
              className="h-7 w-7 p-0 shrink-0 text-nx-ink-3 hover:text-nx-ink"
              onClick={() => onAddItemToStage(stage.stageKey)}
              aria-label={t("crud.kanban.addItemToStage", {
                label: stage.label,
                defaultValue: `Add item to ${stage.label}`,
              })}
              title={t("crud.kanban.addItemToStage", {
                label: stage.label,
                defaultValue: `Add item to ${stage.label}`,
              })}
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-expanded={!isCollapsed}
            className="h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink"
            onClick={onToggleCollapse}
            aria-label={
              isCollapsed
                ? t("crud.kanban.expandStage", {
                    label: stage.label,
                    defaultValue: `Expand ${stage.label}`,
                  })
                : t("crud.kanban.collapseStage", {
                    label: stage.label,
                    defaultValue: `Collapse ${stage.label}`,
                  })
            }
          >
            {isCollapsed ? (
              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-3.5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {!isCollapsed && hasActiveItem && evalResult && (
        <div className="pt-1">
          {evalResult.state === "blocked" ? (
            <Badge
              variant="destructive"
              className="w-full justify-start text-[11px] font-medium gap-1 px-1.5 py-0.5 truncate"
              title={resolveDropEvaluationBadgeLabel(evalResult, t)}
            >
              <Lock className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{resolveDropEvaluationBadgeLabel(evalResult, t)}</span>
            </Badge>
          ) : evalResult.state === "allowed_screen_required" ? (
            <Badge
              variant="outline"
              className="w-full justify-start text-[11px] font-semibold gap-1 px-1.5 py-0.5 border-warning-strong/50 text-nx-warning-strong bg-warning/10 truncate"
            >
              <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{resolveDropEvaluationBadgeLabel(evalResult, t)}</span>
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="w-full justify-start text-[11px] font-semibold gap-1 px-1.5 py-0.5 [border-color:color-mix(in_srgb,var(--nx-accent)_50%,transparent)] text-nx-accent bg-nx-accent-wash truncate"
            >
              <Sparkles className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{resolveDropEvaluationBadgeLabel(evalResult, t)}</span>
            </Badge>
          )}
        </div>
      )}

      {!isCollapsed && stage.headerSummary && (
        <div className="min-w-0 truncate text-xs text-nx-ink-3 tabular-nums">
          {stage.headerSummary(items)}
        </div>
      )}

      {!isCollapsed && renderStageHeaderExtra && (
        <div className="pt-0.5">{renderStageHeaderExtra(stage, items)}</div>
      )}
    </div>
  );
}
