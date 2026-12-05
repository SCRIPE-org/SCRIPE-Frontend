"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Card } from "@core/ui/card";
import { CellDate, CellStatusDot } from "@core/crud/cells";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { History } from "lucide-react";
import { resolveOpportunityStageDotTone } from "../utils/opportunityShowcaseHelpers";
import {
  OpportunityStageTransitionKind,
  type CrmOpportunityStageHistory,
} from "../../domain/entities/OpportunityEntity";

/** Properties for OpportunityAuditTimeline. */
export interface OpportunityAuditTimelineProps {
  stageHistory: CrmOpportunityStageHistory[];
  isRtl?: boolean;
}

/**
 * Timeline component displaying historical stage transitions, skips, and override justifications.
 */
export function OpportunityAuditTimeline({ stageHistory, isRtl }: OpportunityAuditTimelineProps) {
  const { t } = useI18n();

  return (
    <Card className="p-5 border-nx-line bg-nx-surface">
      <div className="flex items-center gap-2 mb-3">
        <History className="size-4 text-nx-accent" aria-hidden="true" />
        <h2 className="text-sm font-bold text-nx-ink font-heading">
          {t("crmOpportunities.detail.stageHistory")}
        </h2>
      </div>

      {stageHistory.length === 0 ? (
        <p className="text-xs text-nx-ink-3 text-center py-6">
          {t("crmOpportunities.detail.noHistory")}
        </p>
      ) : (
        <div
          className="overflow-x-auto no-scrollbar rounded-nx-md border border-nx-line"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <Table className="w-full text-start text-xs border-collapse">
            <TableHeader sticky>
              <TableRow className="bg-nx-raised text-nx-ink-2 font-semibold">
                <TableHead className="px-4 py-2.5 text-start">
                  {t("crmOpportunities.detail.occurredAt")}
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start">
                  {t("crmOpportunities.detail.fromStage")}
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start">
                  {t("crmOpportunities.detail.toStage")}
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start">
                  {t("crmOpportunities.detail.transitionType")}
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start">
                  {t("crmOpportunities.detail.reason")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stageHistory.map((hist) => {
                const isWon = hist.transitionKind === OpportunityStageTransitionKind.ClosedWon;
                const isLost = hist.transitionKind === OpportunityStageTransitionKind.ClosedLost;
                const transitionTone = hist.usedStageOverride
                  ? "warning"
                  : isWon
                    ? "success"
                    : isLost
                      ? "danger"
                      : "neutral";
                return (
                  <TableRow key={hist.id}>
                    <TableCell className="px-4 py-2.5 whitespace-nowrap">
                      <CellDate value={hist.occurredAtUtc} format="datetime" muted />
                    </TableCell>
                    <TableCell className="px-4 py-2.5">
                      {hist.fromStageKey ? (
                        <CellStatusDot
                          variant="pill"
                          tone={resolveOpportunityStageDotTone(hist.fromStageKey)}
                          label={hist.fromStageLabelEnSnapshot || hist.fromStageKey}
                        />
                      ) : (
                        <span className="text-nx-ink-3">—</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2.5">
                      <CellStatusDot
                        variant="pill"
                        tone={resolveOpportunityStageDotTone(hist.toStageKey)}
                        label={hist.toStageLabelEnSnapshot || hist.toStageKey}
                      />
                    </TableCell>
                    <TableCell className="px-4 py-2.5">
                      <CellStatusDot
                        variant="inline"
                        tone={transitionTone}
                        label={
                          hist.usedStageOverride
                            ? t("crmOpportunities.detail.transitionType", {
                                defaultValue: "Stage Override",
                              })
                            : String(hist.transitionKind)
                        }
                      />
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-nx-ink-2 max-w-sm truncate">
                      {hist.reason || "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}
