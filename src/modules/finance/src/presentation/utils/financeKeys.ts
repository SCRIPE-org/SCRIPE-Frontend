import type { FinanceAnalyticsFilter, FinanceListFilter } from "../../domain/entities/Finance";

function normalizeFilter<T extends object>(filter?: T): Record<string, unknown> {
  if (!filter) return {};
  return Object.fromEntries(
    Object.entries(filter as Record<string, unknown>).filter(
      ([, v]) => v !== undefined && v !== "",
    ),
  );
}

/**
 * Tenant-scoped TanStack Query cache keys for sovereign Finance queries (`OSEC-15`).
 */
export const financeKeys = {
  all: (tenantId: string) => ["finance", tenantId] as const,
  branches: (tenantId: string) => ["finance", tenantId, "branches"] as const,
  sites: (tenantId: string) => ["finance", tenantId, "sites"] as const,
  departments: (tenantId: string, branchId?: string) =>
    ["finance", tenantId, "departments", branchId ?? "all"] as const,
  contacts: (tenantId: string, search: string) => ["finance", tenantId, "contacts", search] as const,
  invoices: (tenantId: string, filter?: FinanceListFilter) =>
    ["finance", tenantId, "invoices", normalizeFilter(filter)] as const,
  invoiceDetail: (tenantId: string, id: string) =>
    ["finance", tenantId, "invoice-detail", id] as const,
  payments: (tenantId: string, filter?: FinanceListFilter) =>
    ["finance", tenantId, "payments", normalizeFilter(filter)] as const,
  paymentTimeline: (tenantId: string, id: string) =>
    ["finance", tenantId, "payment-timeline", id] as const,
  summary: (tenantId: string, filter?: FinanceAnalyticsFilter) =>
    ["finance", tenantId, "analytics-summary", normalizeFilter(filter)] as const,
  trend: (tenantId: string, filter?: FinanceAnalyticsFilter) =>
    ["finance", tenantId, "analytics-trend", normalizeFilter(filter)] as const,
  byResource: (tenantId: string, filter?: FinanceAnalyticsFilter) =>
    ["finance", tenantId, "analytics-by-resource", normalizeFilter(filter)] as const,
  byTime: (tenantId: string, filter?: FinanceAnalyticsFilter) =>
    ["finance", tenantId, "analytics-by-time", normalizeFilter(filter)] as const,
  paymentMethods: (tenantId: string, filter?: FinanceAnalyticsFilter) =>
    ["finance", tenantId, "analytics-payment-methods", normalizeFilter(filter)] as const,
};
