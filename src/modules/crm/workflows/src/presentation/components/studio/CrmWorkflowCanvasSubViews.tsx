"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { Badge } from "@core/ui/badge";
import type { CrmWorkflowStageNode } from "./CrmWorkflowCanvas2D";

/** Re-exported tabular transitions sub-view for Pipeline Studio. */
export { CrmWorkflowTransitionsTableView } from "./CrmWorkflowTransitionsTableView";
export { countTransitionRules, formatExitFieldLabel } from "./crmWorkflowTransitionFormatters";
/** Re-exported stage port geometry constants, helpers, and types for Studio canvas nodes. */
export {
  NODE_HEIGHT,
  NODE_WIDTH,
  STAGE_PORTS,
  getPortCoords,
  type StagePortId,
  type StagePortSide,
  type StagePortSpec,
} from "../../utils/crmWorkflowEdgeRouting";

/** Classic sequential stage-strip view mode for inspecting workflow progression without the 2D graph. */
export function CrmWorkflowClassicFlowView({
  t,
  isAr,
  stages,
  selectedStageKey,
  onSelectStage,
}: {
  t: (k: string) => string;
  isAr: boolean;
  stages: CrmWorkflowStageNode[];
  selectedStageKey: string | null;
  onSelectStage: (key: string) => void;
}) {
  const ordered = [...stages].sort((a, b) => a.order - b.order);
  return (
    <div
      className="flex-1 overflow-auto bg-nx-ground p-6 space-y-4"
      data-testid="workflow-classic-flow-surface"
    >
      <div className="flex flex-wrap items-center gap-3">
        {ordered.map((stage, idx) => {
          const isSelected = selectedStageKey === stage.stageKey;
          return (
            <React.Fragment key={stage.stageKey}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectStage(stage.stageKey)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onSelectStage(stage.stageKey);
                }}
                className={`min-w-[205px] rounded-md border bg-nx-surface p-3.5 transition-colors cursor-pointer ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-nx-line hover:border-nx-line-hi"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {stage.isTerminalWon
                      ? t("crmWorkflows.pipelinesPage.stageBadgeWon")
                      : stage.isTerminalLost
                        ? t("crmWorkflows.pipelinesPage.stageBadgeLost")
                        : stage.convertsToDeal
                          ? t("crmWorkflows.pipelinesPage.stageBadgeConverts")
                          : `${t("crmWorkflows.pipelinesPage.stageBadgeStep")} ${idx + 1}`}
                  </Badge>
                  <span className="text-xs font-mono font-bold text-nx-ink">
                    {stage.probability}%
                  </span>
                </div>
                <p className="text-sm font-bold text-nx-ink">
                  {isAr ? stage.labelAr : stage.labelEn}
                </p>
                <p className="text-[11px] text-nx-ink-2 mt-1">
                  {t("crmWorkflows.pipelinesPage.nodeSlaTarget")}: {stage.slaDays}
                  {t("crmWorkflows.workflowStudio.daysShort")} · {stage.requiredExitFields.length}{" "}
                  {t("crmWorkflows.pipelinesPage.nodeGuardsCount")}
                </p>
              </div>
              {idx < ordered.length - 1 && (
                <ArrowRight className="w-4 h-4 text-nx-ink-3 shrink-0 rtl:rotate-180" aria-hidden="true" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
