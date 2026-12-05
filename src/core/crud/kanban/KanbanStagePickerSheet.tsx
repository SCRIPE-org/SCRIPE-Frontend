"use client";

import React, { memo } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@core/ui/sheet";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { cn } from "@core/common/utils";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useCrudI18n } from "../hooks/useCrudI18n";
import { KanbanStageDot } from "./KanbanCardAffordances";
import type { WorkflowKanbanStageConfig } from "./types";

export interface KanbanMobileStageHeaderProps<TItem = any> {
  activeStage: WorkflowKanbanStageConfig<TItem>;
  activeItems: TItem[];
  activeIndex: number;
  totalStages: number;
  onPrev: () => void;
  onNext: () => void;
  onOpenPicker: () => void;
}

/** Single-stage mobile navigator header (`< [• Stage (N) v] Total · Stage X of Y >`). */
export const KanbanMobileStageHeader = memo(function KanbanMobileStageHeader({
  activeStage,
  activeItems,
  activeIndex,
  totalStages,
  onPrev,
  onNext,
  onOpenPicker,
}: KanbanMobileStageHeaderProps) {
  const { t } = useCrudI18n();
  const isOverWipLimit =
    activeStage.wipLimit !== undefined && activeItems.length > activeStage.wipLimit;

  const renderStepButton = (dir: "prev" | "next") => {
    const isPrev = dir === "prev";
    const isDisabled = isPrev ? activeIndex <= 0 : activeIndex >= totalStages - 1;
    const Icon = isPrev ? ChevronLeft : ChevronRight;
    const label = isPrev
      ? t("crud.kanban.previousStage", { defaultValue: "Previous stage" })
      : t("crud.kanban.nextStage", { defaultValue: "Next stage" });

    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        disabled={isDisabled}
        data-testid={`kanban-mobile-stage-${dir}`}
        aria-label={label}
        onClick={isPrev ? onPrev : onNext}
        className="h-9 w-9 shrink-0 rounded-nx-control border-nx-line bg-nx-raised p-0 text-nx-ink-2 hover:text-nx-ink"
      >
        <Icon className="size-4 rtl:rotate-180" aria-hidden="true" />
      </Button>
    );
  };

  return (
    <div
      data-testid="kanban-mobile-stage-header"
      className="flex items-center gap-2 rounded-nx-lg border border-nx-line bg-nx-surface p-2"
    >
      {renderStepButton("prev")}

      <button
        type="button"
        data-testid="kanban-mobile-stage-picker-trigger"
        onClick={onOpenPicker}
        className="flex min-w-0 flex-1 flex-col items-start rounded-nx-control px-2 py-1 text-start transition-colors duration-nx-micro hover:bg-nx-hover focus-visible:outline-none focus-visible:shadow-nx-focus"
      >
        <span className="flex w-full min-w-0 items-center gap-2">
          <KanbanStageDot stage={activeStage} size="sm" />
          <span className="truncate text-sm font-semibold text-nx-ink">{activeStage.label}</span>
          <Badge
            variant={isOverWipLimit ? "destructive" : "secondary"}
            className={cn(
              "rounded-full px-1.5 py-0 text-[11px] font-semibold tabular-nums shrink-0",
              !isOverWipLimit && "border-nx-line bg-nx-raised text-nx-ink-2",
            )}
          >
            {activeItems.length}
            {activeStage.wipLimit !== undefined && ` / ${activeStage.wipLimit}`}
          </Badge>
          <ChevronDown className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-nx-ink-3 tabular-nums">
          {activeStage.headerSummary && (
            <>
              <span className="truncate">{activeStage.headerSummary(activeItems)}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>
            {t("crud.kanban.stageOfTotal", {
              current: activeIndex + 1,
              total: totalStages,
              defaultValue: `Stage ${activeIndex + 1} of ${totalStages}`,
            })}
          </span>
        </span>
      </button>

      {renderStepButton("next")}
    </div>
  );
}) as <TItem = any>(props: KanbanMobileStageHeaderProps<TItem>) => React.ReactElement | null;

export interface KanbanStagePickerSheetProps<TItem = any> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stages: WorkflowKanbanStageConfig<TItem>[];
  stageItemsMap: Map<string, TItem[]>;
  activeStageKey: string;
  onSelectStage: (stageKey: string) => void;
}

/** Mobile bottom sheet allowing fast stage switching from the single-stage Kanban navigator. */
export const KanbanStagePickerSheet = memo(function KanbanStagePickerSheet({
  open,
  onOpenChange,
  stages,
  stageItemsMap,
  activeStageKey,
  onSelectStage,
}: KanbanStagePickerSheetProps) {
  const { t } = useCrudI18n();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        data-testid="kanban-stage-picker-sheet"
        className="px-5 pb-6 pt-5 sm:mx-auto sm:max-w-lg"
      >
        <SheetHeader className="pb-2">
          <SheetTitle className="text-base font-semibold text-nx-ink">
            {t("crud.kanban.selectStage", { defaultValue: "Select stage" })}
          </SheetTitle>
          <SheetDescription className="text-xs text-nx-ink-3">
            {t("crud.kanban.selectStageToBrowse", {
              defaultValue: "Select a stage to browse",
            })}
          </SheetDescription>
        </SheetHeader>

        <ul className="mt-2 flex flex-col gap-1">
          {stages.map((stage) => {
            const stageItems = stageItemsMap.get(stage.stageKey) ?? [];
            const isActive = stage.stageKey === activeStageKey;
            const isOverWip = stage.wipLimit !== undefined && stageItems.length > stage.wipLimit;

            return (
              <li key={stage.stageKey}>
                <button
                  type="button"
                  aria-current={isActive ? "true" : undefined}
                  data-testid={`kanban-stage-picker-option-${stage.stageKey}`}
                  onClick={() => {
                    onSelectStage(stage.stageKey);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-nx-control border px-3.5 py-3 text-start transition-colors duration-nx-micro motion-reduce:transition-none focus-visible:outline-none focus-visible:shadow-nx-focus",
                    isActive
                      ? "bg-nx-accent-wash text-nx-accent [border-color:color-mix(in_srgb,var(--nx-accent)_35%,transparent)]"
                      : "border-transparent text-nx-ink hover:bg-nx-hover active:bg-nx-raised",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <KanbanStageDot stage={stage} size="sm" />
                      <span className="truncate text-sm font-semibold">{stage.label}</span>
                      <Badge
                        variant={isOverWip ? "destructive" : "secondary"}
                        className={cn(
                          "rounded-full px-1.5 py-0 text-[11px] font-semibold tabular-nums shrink-0",
                          !isOverWip && "border-nx-line bg-nx-raised text-nx-ink-2",
                        )}
                      >
                        {stageItems.length}
                        {stage.wipLimit !== undefined && ` / ${stage.wipLimit}`}
                      </Badge>
                    </div>
                    {stage.headerSummary && (
                      <div className="mt-0.5 ps-4 text-xs text-nx-ink-3 tabular-nums truncate">
                        {stage.headerSummary(stageItems)}
                      </div>
                    )}
                  </div>

                  {isActive && (
                    <Check className="size-4 shrink-0 text-nx-accent" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}) as <TItem = any>(props: KanbanStagePickerSheetProps<TItem>) => React.ReactElement | null;
