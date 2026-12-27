"use client";

import React from "react";
import { Calendar, Link as LinkIcon } from "lucide-react";
import {
  CellAvatar,
  CellDate,
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  type CellStatusDotTone,
} from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table/types";
import {
  formatLeadSourceLabel,
  renderLeadsCardGridItemCard,
  renderLeadsSplitDetailCard,
} from "./LeadCardRenderers";
import type { CrmLead, LeadStatus } from "../../domain/entities/LeadEntity";

/** Re-exported card-grid and split-detail renderers for CRM Leads views. */
export { renderLeadsCardGridItemCard, renderLeadsSplitDetailCard };

/** Parameters for building CRM Leads table columns. */
export interface BuildLeadsTableColumnsParams {
  t: (key: string, params?: Record<string, string | number>) => string;
  language: string;
  baseCurrency: string;
  autoConvertToBase: boolean;
  showOriginalCurrencyBadge: boolean;
  convertAmount: (amount: number, from: string, to: string) => number;
  onNavigateLead: (leadId: string) => void;
}

function resolveLeadStatusTone(status: LeadStatus): { tone: CellStatusDotTone; key: string } {
  switch (status) {
    case "Working":
      return { tone: "info", key: "crmLeads.status.working" };
    case "Qualified":
      return { tone: "accent", key: "crmLeads.status.qualified" };
    case "Converted":
      return { tone: "success", key: "crmLeads.status.converted" };
    case "Disqualified":
      return { tone: "danger", key: "crmLeads.status.disqualified" };
    case "New":
    default:
      return { tone: "neutral", key: "crmLeads.status.new" };
  }
}

/** Builds column definitions for the CRM Leads `GenericCrudView` table using `@core/crud/cells`. */
export function buildLeadsTableColumns({
  t,
  baseCurrency,
  autoConvertToBase,
  showOriginalCurrencyBadge,
  convertAmount,
  onNavigateLead,
}: BuildLeadsTableColumnsParams): DataGridColumn<CrmLead>[] {
  return [
    {
      key: "title",
      label: t("crmLeads.table.title"),
      locked: true,
      sortable: true,
      priority: "core",
      minWidth: 165,
      maxWidth: 260,
      render: (_val, lead: CrmLead) => (
        <CellIdentity
          className="min-w-0 max-w-full"
          primary={
            <span data-testid={`lead-row-link-${lead.id}`} dir="auto" className="block truncate">
              {lead.title}
            </span>
          }
          secondary={
            lead.notes ? (
              <span dir="auto" className="block truncate">
                {lead.notes}
              </span>
            ) : undefined
          }
          title={lead.title}
          onClick={() => onNavigateLead(lead.id)}
        />
      ),
    },
    {
      key: "fullName",
      label: t("crmLeads.table.contact"),
      sortable: true,
      priority: "secondary",
      minWidth: 145,
      maxWidth: 205,
      render: (_val, lead: CrmLead) => {
        const name =
          lead.fullName || `${lead.firstName || ""} ${lead.lastName || ""}`.trim() || "—";
        return (
          <div className="flex items-center gap-1.5 min-w-0 max-w-[205px]">
            <CellAvatar
              name={name}
              subtitle={
                lead.email ? (
                  <span dir="ltr" className="block truncate">
                    {lead.email}
                  </span>
                ) : undefined
              }
              size="sm"
              className="min-w-0 flex-1"
            />
            {lead.personContactId && (
              <span
                title={t("crmLeads.contactLink.contactLinked")}
                className="inline-flex items-center justify-center size-4 rounded-full bg-nx-accent-wash text-nx-accent shrink-0"
              >
                <LinkIcon className="size-2.5" aria-hidden="true" />
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      label: t("crmLeads.table.status"),
      sortable: true,
      priority: "core",
      groupable: true,
      minWidth: 105,
      maxWidth: 130,
      render: (_val, lead: CrmLead) => {
        const meta = resolveLeadStatusTone(lead.status);
        return <CellStatusDot label={t(meta.key)} tone={meta.tone} />;
      },
    },
    {
      key: "estimatedValue",
      label: t("crmLeads.table.estimatedValue"),
      sortable: true,
      priority: "core",
      numeric: true,
      align: "end",
      minWidth: 120,
      maxWidth: 145,
      render: (_val, lead: CrmLead) => {
        if (lead.estimatedValue === undefined || lead.estimatedValue === null) {
          return <CellNumeric value={null} align="end" />;
        }
        const origCurr = (lead.currency || "SAR").toUpperCase();
        const isConverted = autoConvertToBase && origCurr !== baseCurrency;
        const convertedVal = isConverted
          ? Math.round(convertAmount(lead.estimatedValue, origCurr, baseCurrency))
          : lead.estimatedValue;
        return (
          <div className="flex flex-col items-end w-full">
            <CellNumeric
              value={lead.estimatedValue}
              format="currency"
              currency={origCurr}
              maximumFractionDigits={0}
              align="end"
              emphasize
            />
            {isConverted && showOriginalCurrencyBadge && (
              <span dir="ltr" className="text-[11px] text-nx-accent tabular-nums">
                ≈ {baseCurrency} {convertedVal.toLocaleString()}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "companyName",
      label: t("crmLeads.table.company"),
      sortable: true,
      priority: "secondary",
      minWidth: 140,
      maxWidth: 185,
      render: (_val, lead: CrmLead) => (
        <CellIdentity
          className="max-w-[180px]"
          primary={
            <span dir="auto" className="block truncate">
              {lead.companyName || "—"}
            </span>
          }
          secondary={
            lead.phone ? (
              <span dir="ltr" className="inline-block tabular-nums">
                {lead.phone}
              </span>
            ) : undefined
          }
        />
      ),
    },
    {
      key: "source",
      label: t("crmLeads.table.source"),
      sortable: true,
      priority: "secondary",
      defaultHidden: true,
      groupable: true,
      minWidth: 130,
      render: (_val, lead: CrmLead) => (
        <CellStatusDot
          variant="pill"
          tone="neutral"
          label={formatLeadSourceLabel(lead.source, t)}
          className="whitespace-nowrap"
        />
      ),
    },
    {
      key: "leadSourceChannel",
      label: t("crmLeads.table.sourceCode", { defaultValue: "Campaign Source Code" }),
      priority: "detail",
      defaultHidden: true,
      minWidth: 150,
      render: (_val, lead: CrmLead) => (
        <span className="text-xs text-nx-ink-2 whitespace-nowrap truncate max-w-[160px] block">
          {lead.leadSourceChannel || "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      label: t("crmLeads.table.date"),
      sortable: true,
      priority: "detail",
      defaultHidden: true,
      minWidth: 120,
      render: (_val, lead: CrmLead) => (
        <CellDate
          value={lead.createdAt}
          format="medium"
          muted
          leadingIcon={<Calendar className="size-3.5" />}
        />
      ),
    },
  ];
}
