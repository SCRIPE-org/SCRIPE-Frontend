import type {
  FinanceInvoiceDetail,
  FinanceInvoiceLine,
  FinanceInvoiceListItem,
  FinanceLineAttribution,
  FinancePayment,
  FinancePaymentAllocation,
  FinancePaymentRefund,
  FinancePaymentTimeline,
} from "../../domain/entities/Finance";

function asNumber(value: unknown, fallback = 0): number {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Normalizes a raw Backend `CustomerInvoiceListResponse` wire payload.
 */
export function normalizeFinanceInvoiceListItem(
  raw: Partial<FinanceInvoiceListItem> & Record<string, unknown>,
): FinanceInvoiceListItem {
  return {
    id: String(raw.id ?? ""),
    invoiceNumber: String(raw.invoiceNumber ?? ""),
    status: String(raw.status ?? "Issued"),
    payerContactId: String(raw.payerContactId ?? ""),
    payerDisplayName: typeof raw.payerDisplayName === "string" ? raw.payerDisplayName : null,
    reservationId: typeof raw.reservationId === "string" ? raw.reservationId : null,
    schedulableResourceId:
      typeof raw.schedulableResourceId === "string" ? raw.schedulableResourceId : null,
    currencyCode: String(raw.currencyCode ?? ""),
    totalAmount: asNumber(raw.totalAmount),
    adjustmentAmount: asNumber(raw.adjustmentAmount),
    effectiveTotalAmount: asNumber(raw.effectiveTotalAmount, asNumber(raw.totalAmount)),
    paidAmount: asNumber(raw.paidAmount),
    outstandingAmount: asNumber(raw.outstandingAmount),
    creditAmount: asNumber(raw.creditAmount),
    issuedAtUtc: String(raw.issuedAtUtc ?? ""),
    dueAtUtc: typeof raw.dueAtUtc === "string" ? raw.dueAtUtc : null,
    scopeLevel: (raw.scopeLevel as FinanceInvoiceListItem["scopeLevel"]) ?? "Tenant",
    branchId: typeof raw.branchId === "string" ? raw.branchId : null,
    siteId: typeof raw.siteId === "string" ? raw.siteId : null,
    departmentId: typeof raw.departmentId === "string" ? raw.departmentId : null,
    sourceEntityTypeKey:
      typeof raw.sourceEntityTypeKey === "string" ? raw.sourceEntityTypeKey : null,
    sourceEntityId: typeof raw.sourceEntityId === "string" ? raw.sourceEntityId : null,
  };
}

/**
 * Normalizes a raw `CustomerInvoiceLineResponse` including redacted rollup rows.
 */
export function normalizeFinanceInvoiceLine(
  raw: Partial<FinanceInvoiceLine> & Record<string, unknown>,
): FinanceInvoiceLine {
  const id = String(raw.id ?? "");
  return {
    id,
    invoiceId: String(raw.invoiceId ?? ""),
    description: String(raw.description ?? ""),
    lineType: String(raw.lineType ?? "Charge"),
    quantity: asNumber(raw.quantity, 1),
    unitAmount: asNumber(raw.unitAmount),
    discountAmount: asNumber(raw.discountAmount),
    taxAmount: asNumber(raw.taxAmount),
    totalAmount: asNumber(raw.totalAmount),
    sortOrder: asNumber(raw.sortOrder),
    priceSnapshotLineId:
      typeof raw.priceSnapshotLineId === "string" ? raw.priceSnapshotLineId : null,
    scopeLevel: (raw.scopeLevel as FinanceInvoiceLine["scopeLevel"]) ?? "Tenant",
    branchId: typeof raw.branchId === "string" ? raw.branchId : null,
    siteId: typeof raw.siteId === "string" ? raw.siteId : null,
    departmentId: typeof raw.departmentId === "string" ? raw.departmentId : null,
    facilityResourceProfileId:
      typeof raw.facilityResourceProfileId === "string" ? raw.facilityResourceProfileId : null,
    sourceEntityTypeKey:
      typeof raw.sourceEntityTypeKey === "string" ? raw.sourceEntityTypeKey : null,
    sourceEntityId: typeof raw.sourceEntityId === "string" ? raw.sourceEntityId : null,
    allocatedAmount: asNumber(raw.allocatedAmount),
    refundedAmount: asNumber(raw.refundedAmount),
    outstandingAmount: asNumber(raw.outstandingAmount),
    isRedacted: Boolean(raw.isRedacted) || id === "redacted",
  };
}

/**
 * Normalizes a full `CustomerInvoiceResponse` with redacted rollup metadata and line ledger balances.
 */
export function normalizeFinanceInvoiceDetail(
  raw: Partial<FinanceInvoiceDetail> & Record<string, unknown>,
): FinanceInvoiceDetail {
  const base = normalizeFinanceInvoiceListItem(raw);
  const rawLines = Array.isArray(raw.lines) ? raw.lines : [];
  return {
    ...base,
    customerContactId: String(raw.customerContactId ?? raw.payerContactId ?? ""),
    priceSnapshotId: typeof raw.priceSnapshotId === "string" ? raw.priceSnapshotId : null,
    facilityResourceProfileId:
      typeof raw.facilityResourceProfileId === "string" ? raw.facilityResourceProfileId : null,
    subtotalAmount: asNumber(raw.subtotalAmount, base.totalAmount),
    discountAmount: asNumber(raw.discountAmount),
    taxAmount: asNumber(raw.taxAmount),
    source: typeof raw.source === "string" ? raw.source : null,
    sourceReference: typeof raw.sourceReference === "string" ? raw.sourceReference : null,
    hasRedactedLines: Boolean(raw.hasRedactedLines),
    redactedLinesAmount: asNumber(raw.redactedLinesAmount),
    redactedLinesCount: asNumber(raw.redactedLinesCount),
    lines: rawLines.map((line) =>
      normalizeFinanceInvoiceLine(line as Partial<FinanceInvoiceLine> & Record<string, unknown>),
    ),
  };
}

/**
 * Normalizes a raw `RecordedPaymentResponse`.
 */
export function normalizeFinancePayment(
  raw: Partial<FinancePayment> & Record<string, unknown>,
): FinancePayment {
  return {
    id: String(raw.id ?? ""),
    paymentNumber: String(raw.paymentNumber ?? ""),
    status: String(raw.status ?? "Recorded"),
    method: (raw.method as FinancePayment["method"]) ?? "Cash",
    currencyCode: String(raw.currencyCode ?? ""),
    amount: asNumber(raw.amount),
    allocatedAmount: asNumber(raw.allocatedAmount),
    unallocatedAmount: asNumber(raw.unallocatedAmount),
    payerContactId: String(raw.payerContactId ?? ""),
    payerDisplayName: typeof raw.payerDisplayName === "string" ? raw.payerDisplayName : null,
    reservationId: typeof raw.reservationId === "string" ? raw.reservationId : null,
    schedulableResourceId:
      typeof raw.schedulableResourceId === "string" ? raw.schedulableResourceId : null,
    facilityResourceProfileId:
      typeof raw.facilityResourceProfileId === "string" ? raw.facilityResourceProfileId : null,
    recordedAtUtc: String(raw.recordedAtUtc ?? ""),
    externalReference: typeof raw.externalReference === "string" ? raw.externalReference : null,
    reason: typeof raw.reason === "string" ? raw.reason : null,
    wasIdempotentReplay: Boolean(raw.wasIdempotentReplay),
    scopeLevel: (raw.scopeLevel as FinancePayment["scopeLevel"]) ?? "Tenant",
    branchId: typeof raw.branchId === "string" ? raw.branchId : null,
    siteId: typeof raw.siteId === "string" ? raw.siteId : null,
    departmentId: typeof raw.departmentId === "string" ? raw.departmentId : null,
    sourceEntityTypeKey:
      typeof raw.sourceEntityTypeKey === "string" ? raw.sourceEntityTypeKey : null,
    sourceEntityId: typeof raw.sourceEntityId === "string" ? raw.sourceEntityId : null,
  };
}

function normalizeAttributions(rawList: unknown): FinanceLineAttribution[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((entry) => {
    const item = entry as Partial<FinanceLineAttribution> & Record<string, unknown>;
    return {
      invoiceLineId: String(item.invoiceLineId ?? ""),
      amount: asNumber(item.amount),
      branchId: typeof item.branchId === "string" ? item.branchId : null,
      facilityResourceProfileId:
        typeof item.facilityResourceProfileId === "string" ? item.facilityResourceProfileId : null,
    };
  });
}

/**
 * Normalizes a `RecordedPaymentTimelineResponse` including line allocations and line refunds.
 */
export function normalizeFinancePaymentTimeline(
  raw: Partial<FinancePaymentTimeline> & Record<string, unknown>,
): FinancePaymentTimeline {
  const allocations = Array.isArray(raw.allocations) ? raw.allocations : [];
  const refunds = Array.isArray(raw.refunds) ? raw.refunds : [];
  const receipts = Array.isArray(raw.receipts) ? raw.receipts : [];

  return {
    payment: normalizeFinancePayment(
      (raw.payment ?? {}) as Partial<FinancePayment> & Record<string, unknown>,
    ),
    allocations: allocations.map((entry) => {
      const alloc = entry as Partial<FinancePaymentAllocation> & Record<string, unknown>;
      return {
        id: String(alloc.id ?? ""),
        paymentId: String(alloc.paymentId ?? ""),
        invoiceId: String(alloc.invoiceId ?? ""),
        amount: asNumber(alloc.amount),
        allocatedAtUtc: String(alloc.allocatedAtUtc ?? ""),
        wasIdempotentReplay: Boolean(alloc.wasIdempotentReplay),
        lineAllocations: normalizeAttributions(alloc.lineAllocations),
      };
    }),
    receipts: receipts.map((entry) => ({
      id: String((entry as { id?: unknown }).id ?? ""),
      paymentId: String((entry as { paymentId?: unknown }).paymentId ?? ""),
      receiptNumber: String((entry as { receiptNumber?: unknown }).receiptNumber ?? ""),
      issuedAtUtc: String((entry as { issuedAtUtc?: unknown }).issuedAtUtc ?? ""),
      wasIdempotentReplay: Boolean(
        (entry as { wasIdempotentReplay?: unknown }).wasIdempotentReplay,
      ),
    })),
    refunds: refunds.map((entry) => {
      const ref = entry as Partial<FinancePaymentRefund> & Record<string, unknown>;
      return {
        id: String(ref.id ?? ""),
        paymentId: String(ref.paymentId ?? ""),
        invoiceId: String(ref.invoiceId ?? ""),
        currencyCode: String(ref.currencyCode ?? ""),
        amount: asNumber(ref.amount),
        reason: String(ref.reason ?? ""),
        refundedAtUtc: String(ref.refundedAtUtc ?? ""),
        wasIdempotentReplay: Boolean(ref.wasIdempotentReplay),
        lineRefunds: normalizeAttributions(ref.lineRefunds),
      };
    }),
  };
}
