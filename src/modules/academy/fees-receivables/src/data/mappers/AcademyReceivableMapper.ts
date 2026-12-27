import type {
  AcademyFeeReceivableItem,
  AcademyFeesSummaryByCurrency,
  AcademyFeesReceivablesResponse,
  PaymentAllocationSummary,
} from "../../domain/entities/AcademyReceivable";
import type {
  AcademyFeeReceivableItemModel,
  AcademyFeesSummaryByCurrencyModel,
  AcademyFeesReceivablesResponseModel,
  PaymentAllocationSummaryModel,
} from "../models/AcademyReceivableModel";

/**
 * Normalizes raw Finance / Academy wire billing statuses into canonical Academy reconciliation labels
 * while preserving unknown statuses verbatim so unbilled fallbacks never mask real Finance states.
 */
export function normalizeBillingStatus(
  status: string,
  paidAmount: number,
  outstandingAmount: number,
): string {
  if (status === "Waived") return "Waived";
  if (status === "Voided" || status === "Void") return "Voided";
  if (status === "Overdue") return "Overdue";
  if (status === "PendingFinanceSync") return "PendingFinanceSync";
  if (status === "FinanceUnavailable") return "FinanceUnavailable";
  if (status === "FreeNonCommercial") return "FreeNonCommercial";
  if (status === "PendingExternalReference") return "PendingExternalReference";
  if (status === "ExternallyConfirmed") return "ExternallyConfirmed";

  if (status === "Paid" || status === "CreditBalance") {
    return paidAmount > 0 && outstandingAmount > 0 ? "PartiallyPaid" : "Paid";
  }

  if (status === "PartiallyPaid") return "PartiallyPaid";

  if (status === "Issued" || status === "Invoiced") {
    return paidAmount > 0 && outstandingAmount > 0 ? "PartiallyPaid" : "Invoiced";
  }

  if (status === "Draft" || status === "Unbilled") {
    return paidAmount > 0 && outstandingAmount > 0 ? "PartiallyPaid" : "Unbilled";
  }

  return status;
}

/**
 * Maps Academy fees & receivables wire models into presentation-ready domain entities.
 */
export class AcademyReceivableMapper {
  static toAllocationEntity(model: PaymentAllocationSummaryModel): PaymentAllocationSummary {
    return {
      paymentId: model.paymentId,
      paymentNumber: model.paymentNumber,
      amount: model.amount,
      currencyCode: model.currencyCode,
      allocatedAtUtc: model.allocatedAtUtc,
      receiptNumber: model.receiptNumber,
    };
  }

  static toItemEntity(model: AcademyFeeReceivableItemModel): AcademyFeeReceivableItem {
    return {
      enrollmentId: model.enrollmentId,
      athleteId: model.athleteId,
      athleteNameEn: model.athleteNameEn,
      athleteNameAr: model.athleteNameAr,
      offeringId: model.offeringId,
      offeringNameEn: model.offeringNameEn,
      offeringNameAr: model.offeringNameAr,
      programId: model.programId,
      programNameEn: model.programNameEn ?? "",
      programNameAr: model.programNameAr ?? model.programNameEn ?? "",
      branchId: model.branchId,
      enrollmentDate: model.enrollmentDate,
      enrollmentStatus: model.enrollmentStatus,
      billingStatus: normalizeBillingStatus(
        model.billingStatus,
        model.paidAmount,
        model.outstandingAmount,
      ),
      quoteAmount: model.quoteAmount,
      priceCurrency: model.priceCurrency,
      financeInvoiceReference: model.financeInvoiceReference,
      financeInvoiceStatus: model.financeInvoiceStatus,
      totalInvoicedAmount: model.totalInvoicedAmount,
      paidAmount: model.paidAmount,
      outstandingAmount: model.outstandingAmount,
      issuedAtUtc: model.issuedAtUtc,
      dueAtUtc: model.dueAtUtc,
      isOverdue: model.isOverdue,
      daysOverdue: model.daysOverdue,
      payerContactId: model.payerContactId,
      notes: model.notes,
      settlementMode: model.settlementMode,
      externalSettlementStatus: model.externalSettlementStatus,
      externalSettlementReference: model.externalSettlementReference,
      externalSettlementConfirmedAtUtc: model.externalSettlementConfirmedAtUtc,
      allocations: (model.allocations || []).map(AcademyReceivableMapper.toAllocationEntity),
    };
  }

  static toSummaryEntity(model: AcademyFeesSummaryByCurrencyModel): AcademyFeesSummaryByCurrency {
    return {
      currencyCode: model.currencyCode,
      totalInvoiced: model.totalInvoiced,
      totalPaid: model.totalPaid,
      totalOutstanding: model.totalOutstanding,
      totalOverdue: model.totalOverdue,
      invoicedCount: model.invoicedCount,
      paidCount: model.paidCount,
      outstandingCount: model.outstandingCount,
      overdueCount: model.overdueCount,
      waivedCount: model.waivedCount,
      unbilledCount: model.unbilledCount,
    };
  }

  static toResponseEntity(
    model: AcademyFeesReceivablesResponseModel,
  ): AcademyFeesReceivablesResponse {
    return {
      items: (model.items || []).map(AcademyReceivableMapper.toItemEntity),
      summaries: (model.summaries || []).map(AcademyReceivableMapper.toSummaryEntity),
      totalCount: model.totalCount || 0,
      page: model.page || 1,
      pageSize: model.pageSize || 50,
      asOfUtc: model.asOfUtc || new Date().toISOString(),
      blockedCapabilities: model.blockedCapabilities || [],
    };
  }
}
