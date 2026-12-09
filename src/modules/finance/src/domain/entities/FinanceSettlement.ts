import type { FinancePayment } from "./Finance";

/**
 * Line-level attribution input for payment allocation or refund requests.
 */
export interface FinanceLineAttributionInput {
  invoiceLineId: string;
  amount: number;
}

/**
 * Line-level attribution summary returned on allocations, refunds, and timelines.
 */
export interface FinanceLineAttribution {
  invoiceLineId: string;
  amount: number;
  branchId: string | null;
  facilityResourceProfileId: string | null;
}

/**
 * Request payload to allocate a recorded payment across an invoice or specific invoice lines.
 */
export interface AllocateFinancePaymentInput {
  invoiceId: string;
  amount: number;
  lineAllocations?: FinanceLineAttributionInput[];
  idempotencyKey: string;
}

/**
 * Request payload to refund a payment against an invoice or specific invoice lines.
 */
export interface RefundFinancePaymentInput {
  invoiceId: string;
  amount: number;
  reason: string;
  externalReference: string | null;
  lineRefunds?: FinanceLineAttributionInput[];
  idempotencyKey: string;
}

/**
 * Payment allocation projection including optional line-level attributions.
 */
export interface FinancePaymentAllocation {
  id: string;
  paymentId: string;
  invoiceId: string;
  amount: number;
  allocatedAtUtc: string;
  wasIdempotentReplay?: boolean;
  lineAllocations: FinanceLineAttribution[];
}

/**
 * Payment receipt acknowledgement projection.
 */
export interface FinancePaymentReceipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  issuedAtUtc: string;
  wasIdempotentReplay?: boolean;
}

/**
 * Payment refund projection including optional line-level attributions.
 */
export interface FinancePaymentRefund {
  id: string;
  paymentId: string;
  invoiceId: string;
  currencyCode: string;
  amount: number;
  reason: string;
  refundedAtUtc: string;
  wasIdempotentReplay?: boolean;
  lineRefunds: FinanceLineAttribution[];
}

/**
 * Append-only financial timeline of allocations, receipts, and refunds for one payment.
 */
export interface FinancePaymentTimeline {
  payment: FinancePayment;
  allocations: FinancePaymentAllocation[];
  receipts: FinancePaymentReceipt[];
  refunds: FinancePaymentRefund[];
}
