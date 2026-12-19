"use client";

import Link from "@core/routing/link";
import { ArrowUpRight } from "lucide-react";
import { CellDate, CellNumeric, CellStatusDot, type CellStatusDotTone } from "@core/crud/cells";
import type { CrmLead, LeadStatus } from "../../domain/entities/LeadEntity";
import { formatLeadSourceLabel } from "./LeadCardRenderers";

/** Props for `LeadDetailDrawerBody`. */
export interface LeadDetailDrawerBodyProps {
  lead: CrmLead;
  t: (key: string, params?: Record<string, string | number>) => string;
  onNavigateFullPage?: () => void;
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

/**
 * Right-side inspector drawer body for CRM Leads matching the Workbench
 * details pattern (KPI cards, overview rows, qualification notes, and full-page link).
 */
export function LeadDetailDrawerBody({ lead, t, onNavigateFullPage }: LeadDetailDrawerBodyProps) {
  const statusMeta = resolveLeadStatusTone(lead.status);
  const contactName =
    lead.fullName || `${lead.firstName || ""} ${lead.lastName || ""}`.trim() || "—";
  const fullPageHref = `/crm/leads/${encodeURIComponent(lead.id)}`;

  return (
    <div className="space-y-5 text-sm" data-testid={`lead-drawer-body-${lead.id}`}>
      <div className="flex items-center justify-between gap-2">
        <CellStatusDot label={t(statusMeta.key)} tone={statusMeta.tone} />
        <Link
          href={fullPageHref}
          onClick={onNavigateFullPage}
          data-testid={`lead-drawer-fullpage-link-${lead.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-nx-accent hover:underline"
        >
          <span>{t("crmLeads.drawer.openFullPage", { defaultValue: "Open full lead page" })}</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 space-y-1">
          <div className="text-xs text-nx-ink-3">
            {t("crmLeads.drawer.estimatedValue", { defaultValue: "Estimated value" })}
          </div>
          <CellNumeric
            value={lead.estimatedValue}
            format="currency"
            currency={lead.currency || "SAR"}
            maximumFractionDigits={0}
            align="start"
            emphasize
            className="text-lg font-bold"
          />
        </div>
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 space-y-1">
          <div className="text-xs text-nx-ink-3">
            {t("crmLeads.drawer.status", { defaultValue: "Status" })}
          </div>
          <div className="text-base font-bold text-nx-ink">{t(statusMeta.key)}</div>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="border-b border-nx-line pb-2 text-xs font-semibold text-nx-ink">
          {t("crmLeads.drawer.information", { defaultValue: "Lead information" })}
        </h4>
        <dl className="divide-y divide-nx-line text-xs">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.contact", { defaultValue: "Contact" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end truncate">{contactName}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.company", { defaultValue: "Company" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end truncate">{lead.companyName || "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.email", { defaultValue: "Email" })}
            </dt>
            <dd dir="ltr" className="font-medium text-nx-ink text-end truncate">
              {lead.email || "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.phone", { defaultValue: "Phone" })}
            </dt>
            <dd dir="ltr" className="font-medium text-nx-ink text-end tabular-nums">
              {lead.phone || "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.owner", { defaultValue: "Owner" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end truncate">
              {lead.ownerDisplayName || "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">
              {t("crmLeads.drawer.source", { defaultValue: "Source" })}
            </dt>
            <dd className="font-medium text-nx-ink text-end">
              {formatLeadSourceLabel(lead.source, t)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("crmLeads.table.date")}</dt>
            <dd className="font-medium text-nx-ink text-end">
              <CellDate value={lead.createdAt} format="medium" />
            </dd>
          </div>
        </dl>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold text-nx-ink">
          {t("crmLeads.drawer.notes", { defaultValue: "Qualification notes" })}
        </h4>
        <div className="rounded-nx-lg border border-nx-line bg-nx-raised p-3.5 text-xs text-nx-ink-2">
          {lead.leadBantNotes ||
            lead.notes ||
            t("crmLeads.drawer.noNotes", { defaultValue: "No qualification notes recorded yet." })}
        </div>
      </div>
    </div>
  );
}
