"use client";

import React, { memo } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@core/ui/sheet";
import { cn } from "@core/common/utils";
import { AlertCircle, ArrowRight, Lock } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanStageDot } from "./KanbanCardAffordances";
import { resolveKanbanItemMetric, resolveKanbanItemTitle } from "./kanbanStageStyleUtils";
import type { CrudColumn } from "../components/generic-crud-view";
import type { DropEvaluationResult, WorkflowKanbanStageConfig } from "./types";

export interface KanbanMoveStageSheetProps<TItem = any> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: TItem | null;
  currentStageKey: string;
  stages: WorkflowKanbanStageConfig<TItem>[];
  evaluateDropTarget?: (item: TItem, targetStageKey: string) => DropEvaluationResult;
  onSelectStage: (item: TItem, targetStageKey: string) => void;
  getItemDisplayName?: (item: TItem) => string;
  columns?: CrudColumn<TItem>[];
}

/** Mobile bottom sheet for moving a Kanban card across workflow stages with 3-state transition evaluation. */
export const KanbanMoveStageSheet = memo(function KanbanMoveStageSheet({
  open,
  onOpenChange,
  item,
  currentStageKey,
  stages,
  evaluateDropTarget,
  onSelectStage,
  getItemDisplayName,
  columns,
}: KanbanMoveStageSheetProps) {
  const { t } = useCrudI18n();
  const resolvedTitle = item ? resolveKanbanItemTitle(item, 0, getItemDisplayName) : "";
  const metricNode = item ? resolveKanbanItemMetric(item, columns) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        data-testid="kanban-move-stage-sheet"
        onClick={(e) => e.stopPropagation()}
        className="px-5 pb-6 pt-5 sm:mx-auto sm:max-w-lg"
      >
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base font-semibold text-nx-ink">
            {t("crud.kanban.moveToStageLabel", { defaultValue: "Move to stage" })}
          </SheetTitle>
          <SheetDescription className="truncate text-sm text-nx-ink-2">
            {resolvedTitle}
          </SheetDescription>
          {metricNode && (
            <div className="flex justify-start text-sm font-medium text-nx-ink-2 tabular-nums">
              {metricNode}
            </div>
          )}
        </SheetHeader>

        {item && (
          <ul className="mt-2 flex flex-col gap-1">
            {stages.map((stage) => {
              const isCurrent = stage.stageKey === currentStageKey;
              const evalResult: DropEvaluationResult = isCurrent
                ? { state: "allowed_instant" }
                : evaluateDropTarget
                  ? evaluateDropTarget(item, stage.stageKey)
                  : { state: "allowed_instant" };
              const isBlocked = !isCurrent && evalResult.state === "blocked";
              const isScreenRequired =
                !isCurrent && evalResult.state === "allowed_screen_required";

              return (
                <li key={stage.stageKey}>
                  <button
                    type="button"
                    disabled={isBlocked}
                    aria-disabled={isBlocked ? "true" : undefined}
                    aria-current={isCurrent ? "true" : undefined}
                    data-testid={`kanban-mobile-move-option-${stage.stageKey}`}
                    data-drop-state={isCurrent ? "current" : evalResult.state}
                    onClick={() => {
                      if (isBlocked) return;
                      if (!isCurrent) {
                        onSelectStage(item, stage.stageKey);
                      }
                      onOpenChange(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-nx-control border px-3.5 py-3 text-start text-sm transition-colors duration-nx-micro motion-reduce:transition-none focus-visible:outline-none focus-visible:shadow-nx-focus",
                      isCurrent
                        ? "bg-nx-accent-wash font-semibold text-nx-accent [border-color:color-mix(in_srgb,var(--nx-accent)_35%,transparent)]"
                        : isBlocked
                          ? "cursor-not-allowed border-transparent font-medium text-nx-ink-3 opacity-60"
                          : "border-transparent font-medium text-nx-ink hover:bg-nx-hover active:bg-nx-raised"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <KanbanStageDot stage={stage} size="sm" />
                      <span className="truncate">{stage.label}</span>
                    </span>

                    {isCurrent ? (
                      <span className="shrink-0 text-xs font-medium text-nx-ink-3">
                        {t("crud.kanban.current", { defaultValue: "Current" })}
                      </span>
                    ) : isBlocked ? (
                      <span className="flex max-w-[55%] shrink-0 items-center gap-1 text-xs text-nx-danger">
                        <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          {evalResult.reason ||
                            t("crud.kanban.transitionBlocked", {
                              defaultValue: "Transition blocked",
                            })}
                        </span>
                      </span>
                    ) : isScreenRequired ? (
                      <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-nx-warning-strong">
                        <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {(
                            evalResult.actionLabel ||
                            evalResult.badgeText ||
                            t("crud.kanban.transitionScreen", {
                              defaultValue: "Transition Screen",
                            })
                          )
                            .replace(/^(?:[\u24D8\u2139\u26A0]\uFE0F?)+\s*/u, "")
                            .trim() ||
                            t("crud.kanban.transitionScreen", {
                              defaultValue: "Transition Screen",
                            })}
                        </span>
                      </span>
                    ) : (
                      <ArrowRight
                        className="size-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 border-t border-nx-line pt-3 text-xs leading-relaxed text-nx-ink-3">
          {t("crud.kanban.moveStageHelper", {
            defaultValue:
              "Choose a stage to move this item. Stage-specific validation still applies.",
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}) as <TItem = any>(props: KanbanMoveStageSheetProps<TItem>) => React.ReactElement | null;
