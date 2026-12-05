"use client";

import type { CrudStatusTabItem, StatGridItem } from "@core/crud/components/generic-crud-view";
import { resolveIntlLocale } from "@core/common/utils";
import { CheckCircle2, Coins, Sparkles, Users } from "lucide-react";
import type { CrmLead, LeadStatus } from "../../domain/entities/LeadEntity";

function formatLeadCurrency(amount: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currency.trim().toUpperCase() || "SAR",
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

/** Builds the 4 compact KPI strip figures for the CRM Leads workspace. */
export function buildLeadsKpiItems(params: {
  items: readonly CrmLead[];
  totalCount: number;
  baseCurrency: string;
  autoConvertToBase: boolean;
  convertAmount: (amount: number, from: string, to: string) => number;
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}): StatGridItem[] {
  const { items, totalCount, baseCurrency, autoConvertToBase, convertAmount, language, t } = params;
  const intlLocale = resolveIntlLocale(language);

  let activeCount = 0;
  let qualifiedCount = 0;
  let totalValue = 0;

  for (const lead of items) {
    if (lead.status === "New" || lead.status === "Working") activeCount += 1;
    if (lead.status === "Qualified") qualifiedCount += 1;
    if (lead.estimatedValue != null) {
      const orig = (lead.currency || "SAR").toUpperCase();
      totalValue += autoConvertToBase
        ? convertAmount(lead.estimatedValue, orig, baseCurrency)
        : lead.estimatedValue;
    }
  }

  return [
    {
      label: t("crmLeads.kpi.totalLeads", { defaultValue: "Total leads" }),
      value: totalCount || items.length,
      icon: Users,
    },
    {
      label: t("crmLeads.kpi.activeLeads", { defaultValue: "Active intake" }),
      value: activeCount,
      icon: Sparkles,
    },
    {
      label: t("crmLeads.kpi.qualifiedLeads", { defaultValue: "Qualified" }),
      value: qualifiedCount,
      icon: CheckCircle2,
    },
    {
      label: t("crmLeads.kpi.pipelineValue", { defaultValue: "Estimated value" }),
      value: formatLeadCurrency(totalValue, baseCurrency, intlLocale),
      icon: Coins,
    },
  ];
}

/** Builds underline status tabs for the CRM Leads list/board workspace. */
export function buildLeadsStatusTabs(params: {
  items: readonly CrmLead[];
  totalCount: number;
  statuses: ReadonlyArray<{ key: LeadStatus | undefined; label: string }>;
}): CrudStatusTabItem[] {
  const { items, totalCount, statuses } = params;
  return statuses.map((st) => ({
    key: st.key ?? "all",
    label: st.label,
    count: st.key ? items.filter((l) => l.status === st.key).length : totalCount || items.length,
    tone:
      st.key === "Working"
        ? "warning"
        : st.key === "Qualified"
          ? "info"
          : st.key === "Converted"
            ? "success"
            : st.key === "Disqualified"
              ? "danger"
              : "neutral",
  }));
}
