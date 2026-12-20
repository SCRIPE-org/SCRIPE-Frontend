import type {
  AllocateFinancePaymentInput,
  FinanceAnalyticsFilter,
  FinanceInvoiceDetail,
  FinanceInvoiceListItem,
  FinanceListFilter,
  FinancePagedResult,
  FinancePayment,
  FinancePaymentAllocation,
  FinancePaymentMethodItem,
  FinancePaymentReceipt,
  FinancePaymentRefund,
  FinancePaymentTimeline,
  FinanceResourcePerformance,
  FinanceSummaryResponse,
  FinanceTimeOfDayBucket,
  FinanceTrendBucket,
  IssueFinanceInvoiceInput,
  RecordFinancePaymentInput,
  RefundFinancePaymentInput,
} from "../../domain/entities/Finance";
import type { IFinanceRepository } from "../../domain/interfaces/IFinanceRepository";
import type { IFinanceService } from "../../domain/interfaces/IFinanceService";

/**
 * Clean Architecture repository mediating Finance ViewModels with `IFinanceService`.
 */
export class FinanceRepository implements IFinanceRepository {
  constructor(private readonly service: IFinanceService) {}

  getInvoices(filter?: FinanceListFilter): Promise<FinancePagedResult<FinanceInvoiceListItem>> {
    return this.service.getInvoices(filter);
  }

  getInvoiceById(id: string): Promise<FinanceInvoiceDetail> {
    return this.service.getInvoiceById(id);
  }

  issueInvoice(input: IssueFinanceInvoiceInput): Promise<{ id: string }> {
    return this.service.issueInvoice(input);
  }

  getPayments(filter?: FinanceListFilter): Promise<FinancePagedResult<FinancePayment>> {
    return this.service.getPayments(filter);
  }

  recordPayment(input: RecordFinancePaymentInput): Promise<FinancePayment> {
    return this.service.recordPayment(input);
  }

  allocatePayment(
    paymentId: string,
    input: AllocateFinancePaymentInput,
  ): Promise<FinancePaymentAllocation> {
    return this.service.allocatePayment(paymentId, input);
  }

  issueReceipt(paymentId: string, idempotencyKey: string): Promise<FinancePaymentReceipt> {
    return this.service.issueReceipt(paymentId, idempotencyKey);
  }

  refundPayment(
    paymentId: string,
    input: RefundFinancePaymentInput,
  ): Promise<FinancePaymentRefund> {
    return this.service.refundPayment(paymentId, input);
  }

  getPaymentTimeline(paymentId: string): Promise<FinancePaymentTimeline> {
    return this.service.getPaymentTimeline(paymentId);
  }

  getSummary(filter?: FinanceAnalyticsFilter): Promise<FinanceSummaryResponse> {
    return this.service.getSummary(filter);
  }

  getTrend(filter?: FinanceAnalyticsFilter): Promise<FinanceTrendBucket[]> {
    return this.service.getTrend(filter);
  }

  getByResource(filter?: FinanceAnalyticsFilter): Promise<FinanceResourcePerformance[]> {
    return this.service.getByResource(filter);
  }

  getByTimeOfDay(filter?: FinanceAnalyticsFilter): Promise<FinanceTimeOfDayBucket[]> {
    return this.service.getByTimeOfDay(filter);
  }

  getPaymentMethods(filter?: FinanceAnalyticsFilter): Promise<FinancePaymentMethodItem[]> {
    return this.service.getPaymentMethods(filter);
  }
}
