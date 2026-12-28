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
} from "../entities/Finance";

/**
 * HTTP service contract for sovereign Finance module operations.
 */
export interface IFinanceService {
  getInvoices(filter?: FinanceListFilter): Promise<FinancePagedResult<FinanceInvoiceListItem>>;
  getInvoiceById(id: string): Promise<FinanceInvoiceDetail>;
  issueInvoice(input: IssueFinanceInvoiceInput): Promise<{ id: string }>;
  getPayments(filter?: FinanceListFilter): Promise<FinancePagedResult<FinancePayment>>;
  recordPayment(input: RecordFinancePaymentInput): Promise<FinancePayment>;
  allocatePayment(
    paymentId: string,
    input: AllocateFinancePaymentInput,
  ): Promise<FinancePaymentAllocation>;
  issueReceipt(paymentId: string, idempotencyKey: string): Promise<FinancePaymentReceipt>;
  refundPayment(paymentId: string, input: RefundFinancePaymentInput): Promise<FinancePaymentRefund>;
  getPaymentTimeline(paymentId: string): Promise<FinancePaymentTimeline>;
  getSummary(filter?: FinanceAnalyticsFilter): Promise<FinanceSummaryResponse>;
  getTrend(filter?: FinanceAnalyticsFilter): Promise<FinanceTrendBucket[]>;
  getByResource(filter?: FinanceAnalyticsFilter): Promise<FinanceResourcePerformance[]>;
  getByTimeOfDay(filter?: FinanceAnalyticsFilter): Promise<FinanceTimeOfDayBucket[]>;
  getPaymentMethods(filter?: FinanceAnalyticsFilter): Promise<FinancePaymentMethodItem[]>;
}
