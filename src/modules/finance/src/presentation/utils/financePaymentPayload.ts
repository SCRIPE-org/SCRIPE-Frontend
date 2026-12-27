import type {
  FinanceInvoiceListItem,
  FinancePaymentMethod,
  FinanceScopeLevel,
  RecordFinancePaymentInput,
} from "../../domain/entities/Finance";

/**
 * Resolves normalized payment ScopeLevel (`Consolidated` invoices normalize down to the narrowest
 * concrete scope coordinate on the payment, defaulting to `"Tenant"`).
 */
export function normalizePaymentScopeLevel(
  requestedOrInvoiceScope: FinanceScopeLevel | null | undefined,
  branchId: string | null,
  siteId: string | null,
  departmentId: string | null,
): FinanceScopeLevel {
  const rawScope = requestedOrInvoiceScope ?? "Tenant";
  if (rawScope !== "Consolidated") {
    return rawScope;
  }
  if (branchId) return "Branch";
  if (siteId) return "Site";
  if (departmentId) return "Department";
  return "Tenant";
}

/**
 * Resolves consistent Venue resource + profile references for invoice-linked payments so callers
 * never send `schedulableResourceId` without a matching `facilityResourceProfileId`.
 */
export async function resolveInvoicePaymentReferences(
  invoice: FinanceInvoiceListItem,
  fetchInvoiceDetail: (id: string) => Promise<{
    schedulableResourceId: string | null;
    facilityResourceProfileId: string | null;
  }>,
): Promise<{ schedulableResourceId: string | null; facilityResourceProfileId: string | null }> {
  if (!invoice.schedulableResourceId) {
    return { schedulableResourceId: null, facilityResourceProfileId: null };
  }
  const detail = await fetchInvoiceDetail(invoice.id);
  if (!detail.facilityResourceProfileId) {
    return { schedulableResourceId: null, facilityResourceProfileId: null };
  }
  return {
    schedulableResourceId: detail.schedulableResourceId ?? invoice.schedulableResourceId,
    facilityResourceProfileId: detail.facilityResourceProfileId,
  };
}

/**
 * Builds the normalized payload & stable idempotency fingerprint for `submitRecordPayment`.
 */
export async function buildRecordPaymentDraft(params: {
  effectiveStandalone: boolean;
  selectedInvoice: FinanceInvoiceListItem | null;
  standaloneContactId: string;
  normalizedCurrency: string;
  method: FinancePaymentMethod;
  numericAmount: number;
  externalReference: string | null;
  reason: string;
  scopeLevel: FinanceScopeLevel;
  recordBranchId: string;
  recordSiteId: string;
  recordDepartmentId: string;
  fetchInvoiceDetail: (id: string) => Promise<{
    schedulableResourceId: string | null;
    facilityResourceProfileId: string | null;
  }>;
}): Promise<{ payload: Omit<RecordFinancePaymentInput, "idempotencyKey">; fingerprint: string }> {
  const {
    effectiveStandalone,
    selectedInvoice,
    standaloneContactId,
    normalizedCurrency,
    method,
    numericAmount,
    externalReference,
    reason,
    scopeLevel,
    recordBranchId,
    recordSiteId,
    recordDepartmentId,
    fetchInvoiceDetail,
  } = params;

  const branchId = effectiveStandalone
    ? recordBranchId || null
    : (selectedInvoice?.branchId ?? null);
  const siteId = effectiveStandalone ? recordSiteId || null : (selectedInvoice?.siteId ?? null);
  const departmentId = effectiveStandalone
    ? recordDepartmentId || null
    : (selectedInvoice?.departmentId ?? null);
  const effectiveScope = normalizePaymentScopeLevel(
    effectiveStandalone ? scopeLevel : selectedInvoice?.scopeLevel,
    branchId,
    siteId,
    departmentId,
  );
  const payerContactId = effectiveStandalone ? standaloneContactId : selectedInvoice!.payerContactId;

  const { schedulableResourceId, facilityResourceProfileId } =
    !effectiveStandalone && selectedInvoice
      ? await resolveInvoicePaymentReferences(selectedInvoice, fetchInvoiceDetail)
      : { schedulableResourceId: null, facilityResourceProfileId: null };

  const fingerprint = JSON.stringify([
    effectiveStandalone ? null : (selectedInvoice?.id ?? null),
    payerContactId,
    normalizedCurrency,
    method,
    numericAmount,
    externalReference,
    reason,
    effectiveScope,
    branchId,
    siteId,
    departmentId,
    schedulableResourceId,
    facilityResourceProfileId,
  ]);

  return {
    fingerprint,
    payload: {
      payerContactId,
      reservationId: effectiveStandalone ? null : (selectedInvoice?.reservationId ?? null),
      schedulableResourceId,
      facilityResourceProfileId,
      method,
      currencyCode: normalizedCurrency,
      amount: numericAmount,
      externalReference,
      reason,
      scopeLevel: effectiveScope,
      branchId,
      siteId,
      departmentId,
      sourceEntityTypeKey: effectiveStandalone
        ? null
        : (selectedInvoice?.sourceEntityTypeKey ?? null),
      sourceEntityId: effectiveStandalone ? null : (selectedInvoice?.sourceEntityId ?? null),
    },
  };
}
