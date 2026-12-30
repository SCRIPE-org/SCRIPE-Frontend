"use client";

import { Calendar } from "lucide-react";
import {
  CellAvatar,
  CellDate,
  CellIdentity,
  CellNumeric,
  CellProgress,
  CellStatusDot,
} from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table/types";
import type { CrmOpportunity, PipelineStageConfig } from "../../domain/entities/OpportunityEntity";
import {
  resolveOpportunityProbability,
  resolveOpportunityStageDotTone,
} from "../utils/opportunityShowcaseHelpers";
import {
  renderOpportunityCardGridItem,
  renderOpportunitySplitDetail,
} from "./opportunitySplitDetailRenderer";

/** Re-exported card-grid and split-pane detail renderers for CRM Opportunities views. */
export { renderOpportunityCardGridItem, renderOpportunitySplitDetail };

/** Builds `GenericCrudView` columns for `CrmOpportunity` records using `@core/crud/cells`. */
export function buildOpportunityColumns(
  t: (key: string, params?: Record<string, string | number>) => string,
  language: string,
  onSelectOpportunity: (opp: CrmOpportunity) => void,
  pipelineStages?: readonly PipelineStageConfig[],
): DataGridColumn<CrmOpportunity>[] {
  const stageProbMap = new Map<string, number>();
  for (const stg of pipelineStages ?? []) {
    if (typeof stg.winProbabilityPercent === "number") {
      stageProbMap.set(stg.stageKey, stg.winProbabilityPercent);
    }
  }

  return [
    {
      key: "title",
      label: t("crmOpportunities.table.title"),
      locked: true,
      sortable: true,
      priority: "core",
      minWidth: 165,
      maxWidth: 280,
      render: (_val, opp: CrmOpportunity) => {
        const accountName =
          opp.accountDisplayName || opp.canonicalContactDisplayName || opp.primaryContactName;
        const kindLabel = t(`crmOpportunities.dealKind.${opp.dealKind}`, {
          defaultValue: opp.dealKind === "NewBusiness" ? "New Business" : opp.dealKind,
        });
        const secondaryParts = [accountName, kindLabel, opp.directCreateRationale].filter(Boolean);
        return (
          <CellIdentity
            className="min-w-0 max-w-full"
            primary={
              <span data-testid={`deal-row-link-${opp.id}`} dir="auto" className="block truncate">
                {opp.title}
              </span>
            }
            secondary={
              <span dir="auto" className="block truncate">
                {secondaryParts.join(" · ")}
              </span>
            }
            title={opp.title}
            onClick={() => onSelectOpportunity(opp)}
          />
        );
      },
    },
    {
      key: "stageKey",
      label: t("crmOpportunities.table.stage"),
      sortable: true,
      priority: "core",
      groupable: true,
      minWidth: 100,
      maxWidth: 130,
      render: (_val, opp: CrmOpportunity) => {
        const label =
          language === "ar" && opp.stageLabelArSnapshot
            ? opp.stageLabelArSnapshot
            : opp.stageLabelEnSnapshot || opp.stageKey.replace("default.", "").replace("_", " ");
        return <CellStatusDot label={label} tone={resolveOpportunityStageDotTone(opp.stageKey)} />;
      },
    },
    {
      key: "status",
      label: t("crmOpportunities.table.status"),
      sortable: true,
      priority: "secondary",
      groupable: true,
      minWidth: 85,
      maxWidth: 110,
      render: (_val, opp: CrmOpportunity) => {
        const statusTone =
          opp.status === "Won" ? "success" : opp.status === "Lost" ? "danger" : "info";
        const statusKey =
          opp.status === "Won"
            ? "crmOpportunities.status.won"
            : opp.status === "Lost"
              ? "crmOpportunities.status.lost"
              : "crmOpportunities.status.open";
        return <CellStatusDot label={t(statusKey)} tone={statusTone} />;
      },
    },
    {
      key: "estimatedAmount",
      label: t("crmOpportunities.table.amount"),
      sortable: true,
      priority: "core",
      numeric: true,
      align: "end",
      minWidth: 105,
      maxWidth: 140,
      render: (_val, opp: CrmOpportunity) => {
        if (opp.maskedFieldKeys?.includes("estimatedAmount")) {
          return (
            <span className="flex w-full justify-end text-end text-sm font-medium text-nx-ink-3 tabular-nums">
              ••••••
            </span>
          );
        }
        return (
          <CellNumeric
            value={opp.estimatedAmount}
            format="currency"
            currency={opp.currencyCode || "SAR"}
            maximumFractionDigits={0}
            align="end"
            emphasize
          />
        );
      },
    },
    {
      key: "probability",
      label: t("crmOpportunities.table.probability", { defaultValue: "Probability" }),
      sortable: true,
      priority: "secondary",
      minWidth: 115,
      maxWidth: 135,
      render: (_val, opp: CrmOpportunity) => (
        <CellProgress
          value={resolveOpportunityProbability(opp, stageProbMap)}
          variant="default"
          barWidthClassName="w-14"
        />
      ),
    },
    {
      key: "targetCloseDate",
      label: t("crmOpportunities.table.targetClose"),
      sortable: true,
      priority: "secondary",
      minWidth: 115,
      maxWidth: 135,
      render: (_val, opp: CrmOpportunity) => {
        const parsed = opp.targetCloseDate ? new Date(opp.targetCloseDate) : null;
        const validDate =
          parsed && !Number.isNaN(parsed.getTime()) && parsed.getFullYear() > 1900
            ? opp.targetCloseDate
            : null;
        return (
          <CellDate
            value={validDate}
            format="medium"
            leadingIcon={<Calendar className="size-3.5" />}
            className="whitespace-nowrap"
          />
        );
      },
    },
    {
      key: "ownerUserId",
      label: t("crmOpportunities.table.owner"),
      priority: "secondary",
      groupable: true,
      minWidth: 120,
      maxWidth: 155,
      render: (_val, opp: CrmOpportunity) => (
        <CellAvatar
          name={opp.ownerDisplayName || t("crmOpportunities.kanban.swimlaneUnassigned")}
          size="sm"
          className="max-w-[150px]"
        />
      ),
    },
    {
      key: "canonicalContactId",
      label: t("crmOpportunities.table.contact"),
      priority: "secondary",
      defaultHidden: true,
      minWidth: 145,
      render: (_val, opp: CrmOpportunity) => {
        const customerLabel =
          opp.accountDisplayName || opp.canonicalContactDisplayName || opp.primaryContactName;
        const hasContact = Boolean(opp.canonicalContactId || opp.accountId);
        return (
          <CellStatusDot
            variant="inline"
            tone={hasContact ? "success" : "warning"}
            label={
              customerLabel ||
              t(
                hasContact
                  ? "crmOpportunities.kanban.contactVerified"
                  : "crmOpportunities.kanban.contactUnlinked",
              )
            }
          />
        );
      },
    },
    {
      key: "directCreateSource",
      label: t("crmOpportunities.table.source", { defaultValue: "Source" }),
      priority: "detail",
      minWidth: 105,
      maxWidth: 130,
      render: (_val, opp: CrmOpportunity) => (
        <span className="text-xs text-nx-ink-2 truncate max-w-[125px] block">
          {opp.directCreateSource || "—"}
        </span>
      ),
    },
    {
      key: "nextStepSummary",
      label: t("crmOpportunities.table.activity", { defaultValue: "Activity" }),
      priority: "detail",
      minWidth: 130,
      maxWidth: 170,
      render: (_val, opp: CrmOpportunity) => (
        <span className="text-xs text-nx-ink-2 truncate max-w-[165px] block">
          {opp.nextStepSummary || "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: t("crmOpportunities.table.createdAt"),
      sortable: true,
      priority: "detail",
      defaultHidden: true,
      minWidth: 120,
      render: (_val, opp: CrmOpportunity) => (
        <CellDate
          value={opp.createdAt}
          format="medium"
          muted
          leadingIcon={<Calendar className="size-3.5" />}
        />
      ),
    },
    {
      key: "discountPercent",
      label: t("crmOpportunities.table.discountPercent"),
      priority: "detail",
      defaultHidden: true,
      numeric: true,
      align: "end",
      minWidth: 110,
      render: (_val, opp: CrmOpportunity) => (
        <CellNumeric value={opp.discountPercent} format="percent" align="end" />
      ),
    },
    {
      key: "approvalEvidenceRef",
      label: t("crmOpportunities.table.boardApprovalRef"),
      priority: "detail",
      defaultHidden: true,
      minWidth: 140,
      render: (_val, opp: CrmOpportunity) => (
        <span className="text-xs text-nx-ink-2 truncate max-w-[160px] block">
          {opp.approvalEvidenceRef || "—"}
        </span>
      ),
    },
  ];
}
