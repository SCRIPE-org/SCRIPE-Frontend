"use client";

import type { CrmWorkflowDefinition } from "@modules/crm/workflows";
import type { PipelineStageConfig } from "../../domain/entities/OpportunityEntity";
import type { OpportunityDrawerFilters } from "../utils/opportunityShowcaseHelpers";
import { BoardSettingsDialog, type BoardSettingsConfig } from "./BoardSettingsDialog";
import { OpportunitiesFiltersSheet } from "./OpportunitiesFiltersSheet";
import { OpportunitiesBulkAssignDialog } from "./OpportunitiesBulkAssignDialog";
import { OpportunitiesBulkStageDialog } from "./OpportunitiesBulkStageDialog";

/** Props for `OpportunitiesOverlays`. */
export interface OpportunitiesOverlaysProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  isRtl: boolean;
  baseCurrency: string;
  activeDealWorkflowId: string;
  onSelectWorkflow: (id: string) => void;
  dealWorkflows: CrmWorkflowDefinition[];
  stages: { key: string | undefined; label: string }[];
  stageFilter: string | undefined;
  pipelineStages: PipelineStageConfig[];
  isFiltersOpen: boolean;
  onFiltersOpenChange: (open: boolean) => void;
  drawerFilters: OpportunityDrawerFilters;
  availableSources: string[];
  onApplyFilters: (nextStage: string | undefined, nextFilters: OpportunityDrawerFilters) => void;
  onResetFilters: () => void;
  bulkAssignIds: string[] | null;
  onClearBulkAssign: () => void;
  onBulkAssignConfirm: (
    ownerUserId: string,
    ownerTeamId?: string,
    assignmentReason?: string,
  ) => Promise<boolean>;
  bulkStageIds: string[] | null;
  onClearBulkStage: () => void;
  onBulkStageConfirm: (targetStageKey: string) => Promise<boolean>;
  isBulkSubmitting: boolean;
  isBoardSettingsOpen: boolean;
  onBoardSettingsOpenChange: (open: boolean) => void;
  boardSettings: BoardSettingsConfig;
  onBoardConfigChange: (config: BoardSettingsConfig) => void;
}

/** Encapsulates Opportunities slide-over Filters Sheet, Bulk Action dialogs, and Board Settings modal. */
export function OpportunitiesOverlays({
  t,
  isRtl,
  baseCurrency,
  activeDealWorkflowId,
  onSelectWorkflow,
  dealWorkflows,
  stages,
  stageFilter,
  pipelineStages,
  isFiltersOpen,
  onFiltersOpenChange,
  drawerFilters,
  availableSources,
  onApplyFilters,
  onResetFilters,
  bulkAssignIds,
  onClearBulkAssign,
  onBulkAssignConfirm,
  bulkStageIds,
  onClearBulkStage,
  onBulkStageConfirm,
  isBulkSubmitting,
  isBoardSettingsOpen,
  onBoardSettingsOpenChange,
  boardSettings,
  onBoardConfigChange,
}: OpportunitiesOverlaysProps) {
  return (
    <>
      <OpportunitiesFiltersSheet
        open={isFiltersOpen}
        onOpenChange={onFiltersOpenChange}
        isRtl={isRtl}
        t={t}
        activeDealWorkflowId={activeDealWorkflowId}
        onSelectWorkflow={onSelectWorkflow}
        dealWorkflows={dealWorkflows}
        stages={stages}
        stageFilter={stageFilter}
        drawerFilters={drawerFilters}
        availableSources={availableSources}
        baseCurrency={baseCurrency}
        onApply={onApplyFilters}
        onReset={onResetFilters}
      />
      <OpportunitiesBulkAssignDialog
        open={Boolean(bulkAssignIds?.length)}
        onOpenChange={(open) => {
          if (!open) onClearBulkAssign();
        }}
        selectedCount={bulkAssignIds?.length ?? 0}
        isSubmitting={isBulkSubmitting}
        onConfirm={onBulkAssignConfirm}
      />
      <OpportunitiesBulkStageDialog
        open={Boolean(bulkStageIds?.length)}
        onOpenChange={(open) => {
          if (!open) onClearBulkStage();
        }}
        selectedCount={bulkStageIds?.length ?? 0}
        stages={pipelineStages}
        isSubmitting={isBulkSubmitting}
        onConfirm={onBulkStageConfirm}
      />
      <BoardSettingsDialog
        open={isBoardSettingsOpen}
        onOpenChange={onBoardSettingsOpenChange}
        stages={pipelineStages.map((s) => ({
          stageKey: s.stageKey,
          labelEn: s.labelEn,
          labelAr: s.labelAr,
        }))}
        config={boardSettings}
        onConfigChange={onBoardConfigChange}
      />
    </>
  );
}
