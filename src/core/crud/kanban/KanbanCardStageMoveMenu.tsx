"use client";

import React, { memo } from "react";
import { Button } from "@core/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { cn } from "@core/common/utils";
import { AlertCircle, ArrowLeftRight, ArrowRight, Lock } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanStageDot } from "./KanbanCardAffordances";
import type { DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";

export interface KanbanCardStageMoveMenuProps<TItem = any> {
  id: string;
  item: TItem;
  resolvedTitle: string;
  targetStages: WorkflowKanbanStageConfig<any>[];
  evaluateDropTarget?: (item: any, targetStageKey: string) => DropEvaluationResult;
  onMoveToStage?: (item: any, targetStageKey: string) => void;
  isOverlayCard?: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Accessible dropdown menu enabling keyboard/touch users to move a Kanban card across valid workflow stages. */
export const KanbanCardStageMoveMenu = memo(function KanbanCardStageMoveMenu({
  id,
  item,
  resolvedTitle,
  targetStages,
  evaluateDropTarget,
  onMoveToStage,
  isOverlayCard = false,
  isOpen,
  onOpenChange,
}: KanbanCardStageMoveMenuProps) {
  const { t } = useCrudI18n();

  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          data-testid={`kanban-card-move-trigger-${id}`}
          aria-label={t("crud.kanban.moveToStage", {
            name: resolvedTitle,
            defaultValue: `Move ${resolvedTitle} to stage`,
          })}
          title={t("crud.kanban.moveToStageLabel", { defaultValue: "Move to stage" })}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.stopPropagation();
            }
          }}
          className={cn(
            "h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink",
            isOverlayCard && "border border-nx-line bg-nx-surface shadow-nx-sm",
          )}
        >
          <ArrowLeftRight className="size-3.5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        data-testid={`kanban-card-move-menu-${id}`}
        className="w-64"
        onClick={(e) => e.stopPropagation()}
      >
        <DropdownMenuLabel>
          {t("crud.kanban.moveToStageLabel", { defaultValue: "Move to stage" })}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {targetStages.map((targetStage) => {
          const evalResult = evaluateDropTarget
            ? evaluateDropTarget(item, targetStage.stageKey)
            : { state: "allowed_instant" as const };
          const isBlocked = evalResult.state === "blocked";
          const isScreenRequired = evalResult.state === "allowed_screen_required";

          return (
            <DropdownMenuItem
              key={targetStage.stageKey}
              disabled={isBlocked}
              data-testid={`kanban-move-option-${id}-${targetStage.stageKey}`}
              data-drop-state={evalResult.state}
              onSelect={() => {
                onMoveToStage?.(item, targetStage.stageKey);
              }}
              className="flex items-center gap-2"
            >
              <KanbanStageDot stage={targetStage} size="sm" />
              <span className="truncate font-medium flex-1">{targetStage.label}</span>
              {isBlocked ? (
                <span className="ms-auto flex items-center gap-1 text-[11px] text-nx-danger truncate max-w-[130px]">
                  <Lock className="size-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {evalResult.reason ||
                      t("crud.kanban.transitionBlocked", { defaultValue: "Transition blocked" })}
                  </span>
                </span>
              ) : isScreenRequired ? (
                <span className="ms-auto flex items-center gap-1 text-[11px] text-nx-warning-strong shrink-0">
                  <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
                  <span>
                    {evalResult.actionLabel ||
                      evalResult.badgeText ||
                      t("crud.kanban.transitionScreen", { defaultValue: "Transition Screen" })}
                  </span>
                </span>
              ) : (
                <ArrowRight
                  className="ms-auto size-3 text-nx-ink-3 rtl:rotate-180 shrink-0"
                  aria-hidden="true"
                />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}) as <TItem = any>(props: KanbanCardStageMoveMenuProps<TItem>) => React.ReactElement | null;
