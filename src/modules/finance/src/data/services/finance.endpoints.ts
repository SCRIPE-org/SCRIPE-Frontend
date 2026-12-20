import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Sovereign Finance API routes plus kebab-case OrganizationCore and PartyKernel lookups.
 */
export const FINANCE_ENDPOINTS = {
  INVOICES: `${V1}/finance/customer-invoices`,
  INVOICE_DETAIL: (id: string) => `${V1}/finance/customer-invoices/${id}`,
  PAYMENTS: `${V1}/finance/recorded-payments`,
  PAYMENT_ALLOCATIONS: (paymentId: string) =>
    `${V1}/finance/recorded-payments/${paymentId}/allocations`,
  PAYMENT_RECEIPTS: (paymentId: string) => `${V1}/finance/recorded-payments/${paymentId}/receipts`,
  PAYMENT_REFUNDS: (paymentId: string) => `${V1}/finance/recorded-payments/${paymentId}/refunds`,
  PAYMENT_TIMELINE: (paymentId: string) => `${V1}/finance/recorded-payments/${paymentId}/timeline`,
  ANALYTICS_SUMMARY: `${V1}/finance/analytics/summary`,
  ANALYTICS_TREND: `${V1}/finance/analytics/trend`,
  ANALYTICS_BY_RESOURCE: `${V1}/finance/analytics/by-resource`,
  ANALYTICS_BY_TIME: `${V1}/finance/analytics/by-time`,
  ANALYTICS_PAYMENT_METHODS: `${V1}/finance/analytics/payment-methods`,
  BRANCHES: `${V1}/branches`,
  SITES: `${V1}/sites`,
  DEPARTMENTS: `${V1}/departments`,
  PARTIES: `${V1}/parties`,
};
