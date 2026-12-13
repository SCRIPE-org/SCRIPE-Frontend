/**
 * Canonical RBAC permissions for the sovereign Finance module.
 * Aligned 1:1 with FinancePermissionProvider in SCRIPE-Backend.
 */
export const FINANCE_PERMISSIONS = {
  ACCOUNTS_VIEW: "finance.accounts.view",
  ACCOUNTS_CREATE: "finance.accounts.create",
  ACCOUNTS_UPDATE: "finance.accounts.update",
  ACCOUNTS_DELETE: "finance.accounts.delete",
  PERIODS_VIEW: "finance.periods.view",
  PERIODS_CREATE: "finance.periods.create",
  PERIODS_UPDATE: "finance.periods.update",
  PERIODS_CLOSE: "finance.periods.close",
  PERIODS_REOPEN: "finance.periods.reopen",
  PERIODS_LOCK: "finance.periods.lock",
  JOURNALS_VIEW: "finance.journals.view",
  JOURNALS_CREATE: "finance.journals.create",
  JOURNALS_UPDATE: "finance.journals.update",
  JOURNALS_APPROVE: "finance.journals.approve",
  JOURNALS_POST: "finance.journals.post",
  JOURNALS_REVERSE: "finance.journals.reverse",
  JOURNALS_DELETE: "finance.journals.delete",
  LEDGER_VIEW: "finance.ledger.view",
  RECEIVABLES_VIEW: "finance.receivables.view",
  RECEIVABLES_CREATE: "finance.receivables.create",
  PAYMENTS_VIEW: "finance.payments.view",
  PAYMENTS_CREATE: "finance.payments.create",
  PAYMENT_ALLOCATIONS_UPDATE: "finance.payment-allocations.update",
  RECEIPTS_CREATE: "finance.receipts.create",
  REFUNDS_APPROVE: "finance.refunds.approve",

  // Compatibility aliases matching VENUE_PERMISSIONS names
  FINANCE_ACCOUNTS_VIEW: "finance.accounts.view",
  FINANCE_ACCOUNTS_CREATE: "finance.accounts.create",
  FINANCE_ACCOUNTS_UPDATE: "finance.accounts.update",
  FINANCE_ACCOUNTS_DELETE: "finance.accounts.delete",
  FINANCE_RECEIVABLES_VIEW: "finance.receivables.view",
  FINANCE_RECEIVABLES_CREATE: "finance.receivables.create",
  FINANCE_PAYMENTS_VIEW: "finance.payments.view",
  FINANCE_PAYMENTS_CREATE: "finance.payments.create",
  FINANCE_PAYMENT_ALLOCATIONS_UPDATE: "finance.payment-allocations.update",
  FINANCE_RECEIPTS_CREATE: "finance.receipts.create",
  FINANCE_REFUNDS_APPROVE: "finance.refunds.approve",
} as const;
