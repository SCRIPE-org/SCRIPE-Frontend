import { resolveIntlLocale } from "@core/common/utils";
import type { FinanceScopeLevel } from "../../domain/entities/Finance";

/** Options for rendering scope labels from IDs. */
export interface FinanceScopeLabelInput {
  scopeLevel?: FinanceScopeLevel | null;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
}

/** Dictionaries resolving OrganizationCore IDs to human-readable labels. */
export interface FinanceScopeLabelMaps {
  branchNameById: Map<string, string>;
  siteNameById: Map<string, string>;
  departmentNameById: Map<string, string>;
  labels: {
    branch: string;
    site: string;
    department: string;
    levels: Record<string, string>;
    tenantWide: string;
  };
}

/**
 * Formats a localized numeric amount (2 decimal places) without a currency prefix,
 * ideal for hero KPI cards where the ISO currency code is rendered as a `StatCard` suffix.
 */
export function formatFinanceAmount(amount: number, language: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(resolveIntlLocale(language), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Formats an amount with optional 3-letter ISO currency code cleanly for LTR numeric cells.
 */
export function formatFinanceMoney(
  amount: number,
  currencyCode: string | null | undefined,
  language: string,
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const trimmedCurrency = currencyCode?.trim().toUpperCase();
  const locale = resolveIntlLocale(language);
  if (trimmedCurrency && /^[A-Z]{3}$/.test(trimmedCurrency)) {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: trimmedCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(safe);
    } catch {
      // Fallback below if Intl rejects custom currency code
    }
  }
  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe)}${trimmedCurrency ? ` ${trimmedCurrency}` : ""}`;
}

/**
 * Formats an ISO UTC timestamp using the active UI locale.
 */
export function formatFinanceDate(
  isoString: string | null | undefined,
  language: string,
  dateStyle: "short" | "medium" = "medium",
): string {
  if (!isoString) return "—";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return new Intl.DateTimeFormat(resolveIntlLocale(language), { dateStyle }).format(parsed);
}

/**
 * Maps Finance invoice statuses to semantic status dot tones.
 */
export function getFinanceInvoiceTone(
  status: string,
  outstandingAmount: number,
): "success" | "warning" | "danger" | "neutral" {
  if (status === "Paid" || (outstandingAmount <= 0 && status !== "Void" && status !== "Voided")) {
    return "success";
  }
  if (status === "Void" || status === "Voided" || status === "Cancelled" || status === "Overdue") {
    return "danger";
  }
  if (outstandingAmount > 0 || status === "PartiallyPaid" || status === "Issued") {
    return "warning";
  }
  return "neutral";
}

/**
 * Builds concise localized scope badges for an invoice, line item, or recorded payment.
 */
export function buildFinanceScopeBadges(
  item: FinanceScopeLabelInput,
  maps: FinanceScopeLabelMaps,
): string[] {
  const badges: string[] = [];
  if (item.scopeLevel) {
    badges.push(maps.labels.levels[item.scopeLevel] ?? item.scopeLevel);
  }
  if (item.branchId) {
    badges.push(
      `${maps.labels.branch}: ${maps.branchNameById.get(item.branchId) ?? item.branchId}`,
    );
  }
  if (item.siteId) {
    badges.push(`${maps.labels.site}: ${maps.siteNameById.get(item.siteId) ?? item.siteId}`);
  }
  if (item.departmentId) {
    badges.push(
      `${maps.labels.department}: ${maps.departmentNameById.get(item.departmentId) ?? item.departmentId}`,
    );
  }
  if (badges.length === 0) {
    badges.push(maps.labels.tenantWide);
  }
  return badges;
}
