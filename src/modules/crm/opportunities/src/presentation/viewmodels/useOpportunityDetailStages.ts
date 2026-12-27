"use client";

import { useMemo } from "react";
import { resolveDefaultStageColor, type CrmStageColorToken } from "@modules/crm/shared";
import type { CrmWorkflowDefinition } from "@modules/crm/types";
import type { PipelineDefinition } from "../../domain/entities/OpportunityEntity";

/** Normalized opportunity stage descriptor for detail stepper rendering. */
export interface ResolvedDetailStage {
  key: string;
  label: string;
  order: number;
  color: CrmStageColorToken;
  customColorHex?: string;
  requiresContact: boolean;
}

const DEFAULT_STAGE_STEPS = [
  {
    key: "default.discovery",
    labelKey: "crmOpportunities.stages.discovery",
    order: 1,
    requiresContact: false,
  },
  {
    key: "default.qualification",
    labelKey: "crmOpportunities.stages.qualification",
    order: 2,
    requiresContact: false,
  },
  {
    key: "default.solution_fit",
    labelKey: "crmOpportunities.stages.solutionFit",
    order: 3,
    requiresContact: false,
  },
  {
    key: "default.proposal",
    labelKey: "crmOpportunities.stages.proposal",
    order: 4,
    requiresContact: true,
  },
  {
    key: "default.negotiation",
    labelKey: "crmOpportunities.stages.negotiation",
    order: 5,
    requiresContact: true,
  },
];

/** Resolves ordered opportunity detail stepper stages from workflow or pipeline definitions. */
export function useOpportunityDetailStages({
  activeDealWorkflow,
  pipeline,
  isRtl,
  t,
}: {
  readonly activeDealWorkflow: CrmWorkflowDefinition | null | undefined;
  readonly pipeline: PipelineDefinition | null | undefined;
  readonly isRtl: boolean;
  readonly t: (key: string) => string;
}): ResolvedDetailStage[] {
  return useMemo(() => {
    const sourceStages =
      activeDealWorkflow?.stages && activeDealWorkflow.stages.length >= 2
        ? activeDealWorkflow.stages
        : (pipeline?.stages ?? []);

    const baseStages: ResolvedDetailStage[] =
      sourceStages.length > 0
        ? [...sourceStages]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((s) => {
              const rawStage = s as {
                category?: "todo" | "in_progress" | "done" | "lost";
                color?: string;
                customColorHex?: string;
                properties?: Record<string, string>;
              };
              return {
                key: s.stageKey,
                label: isRtl && s.labelAr ? s.labelAr : s.labelEn,
                order: s.sortOrder,
                color: resolveDefaultStageColor(
                  s.stageKey,
                  rawStage.category,
                  s.sortOrder,
                  rawStage.color,
                ),
                customColorHex: rawStage.customColorHex || rawStage.properties?.customColorHex,
                requiresContact:
                  s.stageKey !== "terminal-lost" &&
                  rawStage.category !== "lost" &&
                  Boolean(s.requiresVerifiedContact || s.requiredExitFields?.includes("canonicalContactId")),
              };
            })
        : DEFAULT_STAGE_STEPS.map((st) => ({
            ...st,
            label: t(st.labelKey),
            color: resolveDefaultStageColor(st.key, "in_progress", st.order),
            customColorHex: undefined as string | undefined,
          }));

    return activeDealWorkflow?.properties?.customTerminalStages === "true"
      ? baseStages
      : [
          ...baseStages,
          ...(baseStages.some((s) => s.key === "terminal-won" || s.key.includes("won"))
            ? []
            : [
                {
                  key: "terminal-won",
                  label: t("crmOpportunities.stages.closed_won"),
                  order: baseStages.length + 1,
                  color: resolveDefaultStageColor("terminal-won", "done", baseStages.length + 1),
                  customColorHex: undefined,
                  requiresContact: true,
                },
              ]),
          ...(baseStages.some((s) => s.key === "terminal-lost" || s.key.includes("lost"))
            ? []
            : [
                {
                  key: "terminal-lost",
                  label: t("crmOpportunities.stages.closed_lost"),
                  order: baseStages.length + 2,
                  color: resolveDefaultStageColor("terminal-lost", "lost", baseStages.length + 2),
                  customColorHex: undefined,
                  requiresContact: false,
                },
              ]),
        ];
  }, [activeDealWorkflow, pipeline, isRtl, t]);
}
