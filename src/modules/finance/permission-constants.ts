/**
 * Canonical RBAC permissions for the sovereign Finance module.
 * Aligned 1:1 with FinancePermissionProvider in SCRIPE-Backend.
 */
export const FINANCE_PERMISSIONS = {
  RECEIVABLES_VIEW: "finance.receivables.view",
  RECEIVABLES_CREATE: "finance.receivables.create",
  PAYMENTS_VIEW: "finance.payments.view",
  PAYMENTS_CREATE: "finance.payments.create",
  PAYMENT_ALLOCATIONS_UPDATE: "finance.payment-allocations.update",
  RECEIPTS_CREATE: "finance.receipts.create",
  REFUNDS_APPROVE: "finance.refunds.approve",

  // Compatibility aliases matching VENUE_PERMISSIONS names
  FINANCE_RECEIVABLES_VIEW: "finance.receivables.view",
  FINANCE_RECEIVABLES_CREATE: "finance.receivables.create",
  FINANCE_PAYMENTS_VIEW: "finance.payments.view",
  FINANCE_PAYMENTS_CREATE: "finance.payments.create",
  FINANCE_PAYMENT_ALLOCATIONS_UPDATE: "finance.payment-allocations.update",
  FINANCE_RECEIPTS_CREATE: "finance.receipts.create",
  FINANCE_REFUNDS_APPROVE: "finance.refunds.approve",
} as const;
