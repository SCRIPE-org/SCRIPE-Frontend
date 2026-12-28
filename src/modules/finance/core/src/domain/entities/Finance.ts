/**
 * Operational scope granularity for Finance invoices, lines, and recorded payments.
 */
export type FinanceScopeLevel =
  | "Tenant"
  | "Branch"
  | "Site"
  | "Department"
  | "Consolidated"
  | (string & {});

/**
 * Payment tender method supported by Finance external/manual payment recording.
 */
export type FinancePaymentMethod = "Cash" | "Card" | "POS" | "BankTransfer" | "Other";

/**
 * Classification of an invoice line item.
 */
export type FinanceInvoiceLineType = "Charge" | "Adjustment" | "Tax" | "Discount" | (string & {});

/**
 * Summary invoice projection returned by `GET /api/v1/finance/customer-invoices`.
 */
export interface FinanceInvoiceListItem {
  id: string;
  invoiceNumber: string;
  status: string;
  payerContactId: string;
  payerDisplayName: string | null;
  reservationId: string | null;
  schedulableResourceId: string | null;
  currencyCode: string;
  totalAmount: number;
  adjustmentAmount: number;
  effectiveTotalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  creditAmount: number;
  issuedAtUtc: string;
  dueAtUtc: string | null;
  scopeLevel: FinanceScopeLevel;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  sourceEntityTypeKey: string | null;
  sourceEntityId: string | null;
}

/**
 * Individual invoice line projection (or redacted cross-branch rollup line when `isRedacted === true`).
 */
export interface FinanceInvoiceLine {
  id: string;
  invoiceId: string;
  description: string;
  lineType: FinanceInvoiceLineType;
  quantity: number;
  unitAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  sortOrder: number;
  priceSnapshotLineId: string | null;
  scopeLevel: FinanceScopeLevel;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  facilityResourceProfileId: string | null;
  sourceEntityTypeKey: string | null;
  sourceEntityId: string | null;
  allocatedAmount: number;
  refundedAmount: number;
  outstandingAmount: number;
  isRedacted: boolean;
}

/**
 * Full customer invoice detail including authorized lines and redacted cross-branch rollup totals.
 */
export interface FinanceInvoiceDetail {
  id: string;
  invoiceNumber: string;
  status: string;
  customerContactId: string;
  payerContactId: string;
  payerDisplayName: string | null;
  reservationId: string | null;
  priceSnapshotId: string | null;
  schedulableResourceId: string | null;
  facilityResourceProfileId: string | null;
  currencyCode: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  adjustmentAmount: number;
  effectiveTotalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  creditAmount: number;
  issuedAtUtc: string;
  dueAtUtc: string | null;
  source: string | null;
  sourceReference: string | null;
  scopeLevel: FinanceScopeLevel;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  sourceEntityTypeKey: string | null;
  sourceEntityId: string | null;
  hasRedactedLines: boolean;
  redactedLinesAmount: number;
  redactedLinesCount: number;
  lines: FinanceInvoiceLine[];
}

/**
 * Explicit line item payload when issuing a customer invoice.
 */
export interface FinanceInvoiceLineInput {
  description: string;
  lineType: FinanceInvoiceLineType;
  quantity: number;
  unitAmount: number;
  discountAmount: number;
  taxAmount: number;
  priceSnapshotLineId?: string | null;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  facilityResourceProfileId?: string | null;
  sourceEntityTypeKey?: string | null;
  sourceEntityId?: string | null;
}

/**
 * Request input to issue a Finance-owned customer invoice across Tenant/Branch/Site/Department
 * or Consolidated scopes without requiring Venue.
 */
export interface IssueFinanceInvoiceInput {
  customerContactId: string;
  payerContactId: string;
  reservationId?: string | null;
  priceSnapshotId?: string | null;
  schedulableResourceId?: string | null;
  facilityResourceProfileId?: string | null;
  currencyCode: string;
  dueAtUtc?: string | null;
  source?: string | null;
  sourceReference?: string | null;
  lines: FinanceInvoiceLineInput[];
  scopeLevel?: FinanceScopeLevel;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  sourceEntityTypeKey?: string | null;
  sourceEntityId?: string | null;
  idempotencyKey?: string;
}

/**
 * Recorded manual/external payment projection with operational scope metadata.
 */
export interface FinancePayment {
  id: string;
  paymentNumber: string;
  status: string;
  method: FinancePaymentMethod;
  currencyCode: string;
  amount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  payerContactId: string;
  payerDisplayName: string | null;
  reservationId: string | null;
  schedulableResourceId: string | null;
  facilityResourceProfileId: string | null;
  recordedAtUtc: string;
  externalReference: string | null;
  reason: string | null;
  wasIdempotentReplay?: boolean;
  scopeLevel: FinanceScopeLevel;
  branchId: string | null;
  siteId: string | null;
  departmentId: string | null;
  sourceEntityTypeKey: string | null;
  sourceEntityId: string | null;
}

/**
 * Request payload to record a manual or external payment.
 */
export interface RecordFinancePaymentInput {
  payerContactId: string;
  reservationId: string | null;
  schedulableResourceId: string | null;
  facilityResourceProfileId: string | null;
  method: FinancePaymentMethod;
  currencyCode: string;
  amount: number;
  externalReference: string | null;
  reason: string | null;
  scopeLevel?: FinanceScopeLevel;
  branchId?: string | null;
  siteId?: string | null;
  departmentId?: string | null;
  sourceEntityTypeKey?: string | null;
  sourceEntityId?: string | null;
  idempotencyKey?: string;
}

export * from "./FinanceAnalytics";
export * from "./FinanceSettlement";
