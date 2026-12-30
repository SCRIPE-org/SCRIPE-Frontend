"use client";

import Link from "@core/routing/link";
import { ArrowUpRight } from "lucide-react";
import { CellDate, CellNumeric, CellStatusDot } from "@core/crud/cells";
import type { CrmOpportunity, PipelineStageConfig } from "../../domain/entities/OpportunityEntity";
import {
  resolveOpportunityProbability,
  resolveOpportunityStageDotTone,
} from "../utils/opportunityShowcaseHelpers";

/** Props for `OpportunityDetailDrawerBody`. */
export interface OpportunityDetailDrawerBodyProps {
  opp: CrmOpportunity;
  pipelineStages?: readonly PipelineStageConfig[];
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  onNavigateFullPage?: () => void;
}

/**
 * Right-side inspector drawer body for CRM Opportunities matching the Workbench
 * details pattern (KPI cards, key-value overview rows, next action card, and full-page link).
 */
export function OpportunityDetailDrawerBody({
  opp,
  pipelineStages,
  language,
  t,
  onNavigateFullPage,
}: OpportunityDetailDrawerBodyProps) {
  const stageProbMap = new Map<string, number>();
  for (const stg of pipelineStages ?? []) {
    if (typeof stg.winProbabilityPercent === "number") {
      stageProbMap.set(stg.stageKey, stg.winProbabilityPercent);
    }
  }

  const probability = resolveOpportunityProbability(opp, stageProbMap);
  const stageLabel =
    language === "ar" && opp.stageLabelArSnapshot
      ? opp.stageLabelArSnapshot
      : opp.stageLabelEnSnapshot || opp.stageKey.replace("default.", "").replace("_", " ");
  const accountLabel =
    opp.accountDisplayName || opp.canonicalContactDisplayName || opp.primaryContactName || "—";
  const isMasked = Boolean(opp.maskedFieldKeys?.includes("estimatedAmount"));
  const currency = opp.currencyCode || "SAR";
  const weightedAmount =
    !isMasked && opp.estimatedAmount != null
      ? Math.round(Number(opp.estimatedAmount) * (probability / 100))
      : null;

  const parsedClose = opp.targetCloseDate ? new Date(opp.targetCloseDate) : null;
  const validCloseDate =
    parsedClose && !Number.isNaN(parsedClose.getTime()) && parsedClose.getFullYear() > 1900
      ? opp.targetCloseDate
      : null;

  const fullPageHref = `/crm/opportunities/${encodeURIComponent(opp.id)}`;

  return (
    <div className="space-y-5 text-sm" data-testid={`opportunity-drawer-body-${opp.id}`}>
      <div className="flex items-center justify-between gap-2">
        <CellStatusDot label={stageLabel} tone={resolveOpportunityStageDotTone(opp.stageKey)} />
        <Link
          href={fullPageHref}
          onClick={onNavigateFullPage}
          data-testid={`opportunity-drawer-fullpage-link-${opp.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-nx-accent hover:underline"
        >
          <span>
            {t("crmOpportunities.drawer.openFullPage", { defaultValue: "Open full deal page" })}
          </span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 space-y-1">
          <div className="text-xs text-nx-ink-3">
            {t("crmOpportunities.drawer.dealValue", { defaultValue: "Deal value" })}
          </div>
          {isMasked ? (
            <div className="text-lg font-bold text-nx-ink-3 tabular-nums">••••••</div>
          ) : (
            <CellNumeric
              value={opp.estimatedAmount}
              format="currency"
              currency={currency}
              maximumFractionDigits={0}
              align="start"
              emphasize
              className="text-lg font-bold"
            />
          )}
        </div>
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 space-y-1">
          <div className="text-xs text-nx-ink-3">
            {t("crmOpportunities.drawer.probability", { defaultValue: "Probability" })}
          </div>
          <div dir="ltr" className="text-lg font-bold text-nx-ink tabular-nums">
            {probability}%
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="border-b border-nx-line pb-2 text-xs font-semibold text-nx-ink">
          {t("crmOpportunities.drawer.information", { defaultValue: "Opportunity information" })}
        </h4>
        <dl className="divide-y divide-nx-line text-xs">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("crmOpportunities.table.contact")}</dt>
            <dd className="font-medium text-nx-ink text-end truncate">{accountLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("crmOpportunities.table.owner")}</dt>
            <dd className="font-medium text-nx-ink text-end truncate">
              {opp.ownerDisplayName || t("crmOpportunities.kanban.swimlaneUnassigned")}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("crmOpportunities.table.targetClose")}</dt>
            <dd className="font-medium text-nx-ink text-end">
              <CellDate value={validCloseDate} format="medium" />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmOpportunities.table.source", { defaultValue: "Source" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end">{opp.directCreateSource || "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("crmOpportunities.table.stage")}</dt>
            <dd className="font-medium text-nx-ink text-end">{stageLabel}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmOpportunities.drawer.weightedValue", { defaultValue: "Weighted value" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end">
              {isMasked ? (
                <span className="tabular-nums text-nx-ink-3">••••••</span>
              ) : (
                <CellNumeric
                  value={weightedAmount}
                  format="currency"
                  currency={currency}
                  maximumFractionDigits={0}
                  align="end"
                  emphasize
                />
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-nx-ink">
          {t("crmOpportunities.drawer.nextAction", { defaultValue: "Next action" })}
        </h4>
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 text-xs space-y-1">
          <p className="font-semibold text-nx-ink">
            {opp.nextStepSummary ||
              t("crmOpportunities.drawer.noNextAction", {
                defaultValue: "No next action scheduled yet.",
              })}
          </p>
          {validCloseDate && (
            <div className="text-nx-ink-3">
              <CellDate value={validCloseDate} format="medium" muted />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
