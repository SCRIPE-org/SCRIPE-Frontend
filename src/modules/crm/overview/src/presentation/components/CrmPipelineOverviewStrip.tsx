"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { ShieldCheck, Lock } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { cn } from "@core/common/utils";
import type { CrmPipelineOverview, CrmStageKey } from "../../domain/entities/OverviewEntity";
import { STAGE_COLOR_PALETTE, resolveDefaultStageColor, useCrmCurrency } from "@modules/crm/shared";
import { useCrmWorkflowsStore } from "@modules/crm/types";

/** Props for `CrmPipelineOverviewStrip`. */
export interface CrmPipelineOverviewStripProps {
  pipeline: CrmPipelineOverview;
  activeFilterStage?: CrmStageKey;
  onSelectStage?: (stage: CrmStageKey) => void;
  className?: string;
}

/**
 * Interactive stage velocity strip on CRM Overview with contact-gate cues and currency totals.
 */
export function CrmPipelineOverviewStrip({
  pipeline,
  activeFilterStage,
  onSelectStage,
  className,
}: CrmPipelineOverviewStripProps) {
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const workflows = useCrmWorkflowsStore((s) => s.workflows);
  const { baseCurrency, autoConvertToBase, convertAmount } = useCrmCurrency();
  const sourceCurrency = pipeline?.currency ?? "SAR";
  const displayCurrency = autoConvertToBase ? baseCurrency : sourceCurrency;
  const convertedTotal = convertAmount(
    pipeline?.totalPipelineValue ?? 0,
    sourceCurrency,
    displayCurrency,
  );

  const getStageDisplayName = (stageKey: string, fallbackName: string) => {
    if (!isRtl) return fallbackName;
    for (const wf of workflows) {
      const match = wf.stages?.find((s) => s.stageKey === stageKey);
      if (match?.labelAr) return match.labelAr;
    }
    const suffix = stageKey.split(".").pop() || "";
    switch (suffix) {
      case "discovery":
        return t("crm.pipeline.stages.discovery");
      case "qualification":
        return t("crm.pipeline.stages.qualification");
      case "solution_fit":
        return t("crm.pipeline.stages.solution_fit");
      case "proposal":
        return t("crm.pipeline.stages.proposal");
      case "negotiation":
        return t("crm.pipeline.stages.negotiation");
      case "won":
      case "closed_won":
        return t("crm.pipeline.stages.won");
      case "lost":
      case "closed_lost":
        return t("crm.pipeline.stages.lost");
      default:
        return fallbackName;
    }
  };

  const getPipelineDisplayName = () => {
    if (!isRtl) return pipeline.name;
    const match = workflows.find(
      (wf) =>
        wf.id === (pipeline as { id?: string }).id ||
        wf.nameEn?.toLowerCase() === pipeline.name?.toLowerCase(),
    );
    return match?.nameAr || pipeline.name;
  };

  return (
    <Card
      className={cn(
        "rounded-nx-lg border border-nx-line bg-nx-surface p-3.5 sm:p-4 space-y-3",
        className,
      )}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-sm font-bold text-nx-ink flex items-center gap-2">
            <span>{t("crm.pipeline.title")}</span>
            <span className="text-xs font-medium text-nx-ink-3">({getPipelineDisplayName()})</span>
          </h2>
          <p className="text-xs text-nx-ink-2">{t("crm.pipeline.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto text-xs">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-nx-sm bg-nx-raised border border-nx-line text-nx-ink-2 tabular-nums">
            <span className="font-semibold text-nx-ink">{pipeline.totalDeals}</span>
            <span>{t("crm.pipeline.dealsCount")}</span>
          </div>
          <div
            data-testid="crm-overview-pipeline-total"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-nx-sm bg-nx-raised border border-nx-line text-nx-ink-2 tabular-nums"
          >
            <span dir="ltr" className="font-bold text-nx-accent tabular-nums">
              {displayCurrency} {convertedTotal.toLocaleString()}
            </span>
            {autoConvertToBase && sourceCurrency !== displayCurrency && (
              <span dir="ltr" className="text-[11px] text-nx-ink-3 tabular-nums">
                ({sourceCurrency} {(pipeline?.totalPipelineValue ?? 0).toLocaleString()})
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2">
        {(Array.isArray(pipeline?.stages)
          ? [...pipeline.stages].sort((a, b) => a.sortOrder - b.sortOrder)
          : []
        ).map((stage, idx) => {
          const isSelected = activeFilterStage === stage.key;
          const isProposalOrAfter = stage.requiresVerifiedContact;
          const stageColor = resolveDefaultStageColor(stage.key, undefined, stage.sortOrder);
          const colorMeta = STAGE_COLOR_PALETTE[stageColor] ?? STAGE_COLOR_PALETTE.blue;

          return (
            <Button
              key={stage.key}
              type="button"
              variant="ghost"
              data-stage-color={stageColor}
              onClick={() => onSelectStage?.(stage.key)}
              className={cn(
                "group relative flex h-auto flex-col items-stretch justify-between p-2.5 rounded-nx-md border text-start transition-colors duration-nx-micro select-none whitespace-normal",
                colorMeta.headerBorderClass,
                isSelected
                  ? "border-nx-accent bg-nx-raised ring-1 ring-nx-accent"
                  : cn("hover:border-nx-line-hi hover:bg-nx-raised", colorMeta.borderClass),
              )}
            >
              <div className="flex items-center justify-between w-full">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-nx-ink-2 group-hover:text-nx-ink">
                  <span className={cn("w-2 h-2 rounded-full shrink-0", colorMeta.dotClass)} />
                  <span>{getStageDisplayName(stage.key, stage.name)}</span>
                </span>
                {isProposalOrAfter ? (
                  <span
                    title={t("crm.pipeline.contactRequiredNotice")}
                    className="flex items-center text-nx-warning-strong"
                  >
                    <Lock className="size-3 text-nx-warning-strong" aria-hidden="true" />
                  </span>
                ) : (
                  <span
                    className={cn(
                      "text-[11px] tabular-nums px-1.5 py-0.5 rounded border",
                      colorMeta.badgeClass,
                    )}
                  >
                    #{idx + 1}
                  </span>
                )}
              </div>

              <div className="mt-2 space-y-0.5 w-full">
                <div className="text-sm font-bold tabular-nums text-nx-ink">
                  {stage.count}
                  <span className="text-[11px] font-normal text-nx-ink-3 ms-1">
                    {t("crm.pipeline.dealsCount")}
                  </span>
                </div>
                <div dir="ltr" className="text-xs font-medium tabular-nums text-nx-ink-2 truncate">
                  {displayCurrency}{" "}
                  {convertAmount(stage.value, sourceCurrency, displayCurrency).toLocaleString()}
                </div>
              </div>

              {isProposalOrAfter && (
                <div className="mt-1.5 pt-1 border-t border-nx-line flex items-center gap-1 text-[11px] text-nx-warning-strong font-medium w-full">
                  <ShieldCheck className="size-3 shrink-0" />
                  <span className="truncate">{t("crm.pipeline.contactGate")}</span>
                </div>
              )}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
