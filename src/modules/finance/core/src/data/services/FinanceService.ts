import type { IApiService } from "@core/interfaces/api.interface";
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
import type { IFinanceService } from "../../domain/interfaces/IFinanceService";
import {
  normalizeFinanceInvoiceDetail,
  normalizeFinanceInvoiceListItem,
  normalizeFinancePayment,
  normalizeFinancePaymentTimeline,
} from "../models/FinanceModel";
import { FINANCE_ENDPOINTS } from "./finance.endpoints";

function buildListQuery(filter?: FinanceListFilter): string {
  const query = new URLSearchParams({
    page: String(filter?.page ?? 1),
    pageSize: String(filter?.pageSize ?? 50),
  });
  if (filter?.reservationId) query.set("reservationId", filter.reservationId);
  if (filter?.payerContactId) query.set("payerContactId", filter.payerContactId);
  if (filter?.sortBy) query.set("sortBy", filter.sortBy);
  if (filter?.sortDirection) query.set("sortDirection", filter.sortDirection);
  if (filter?.branchId) query.set("branchId", filter.branchId);
  if (filter?.siteId) query.set("siteId", filter.siteId);
  if (filter?.departmentId) query.set("departmentId", filter.departmentId);
  return query.toString();
}

function buildAnalyticsQuery(filter?: FinanceAnalyticsFilter, includeResource = true): string {
  const query = new URLSearchParams();
  if (filter?.dateFromUtc) query.set("dateFromUtc", filter.dateFromUtc);
  if (filter?.dateToUtc) query.set("dateToUtc", filter.dateToUtc);
  if (filter?.interval) query.set("interval", filter.interval);
  if (filter?.currencyCode) query.set("currencyCode", filter.currencyCode);
  if (includeResource && filter?.resourceId) query.set("resourceId", filter.resourceId);
  if (filter?.facilityResourceProfileId) {
    query.set("facilityResourceProfileId", filter.facilityResourceProfileId);
  }
  if (filter?.branchId) query.set("branchId", filter.branchId);
  if (filter?.siteId) query.set("siteId", filter.siteId);
  if (filter?.departmentId) query.set("departmentId", filter.departmentId);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Sovereign Finance HTTP service targeting `/api/v1/finance/*`.
 * Decoupled completely from Venue modules and supports Branch/Site/Department scopes,
 * consolidated redacted invoice detail reads, and line-level allocations/refunds.
 */
export class FinanceService implements IFinanceService {
  constructor(private readonly api: IApiService) {}

  async getInvoices(
    filter?: FinanceListFilter,
  ): Promise<FinancePagedResult<FinanceInvoiceListItem>> {
    const res = await this.api.get<FinancePagedResult<Record<string, unknown>>>(
      `${FINANCE_ENDPOINTS.INVOICES}?${buildListQuery(filter)}`,
    );
    return {
      ...res,
      items: (res?.items ?? []).map(normalizeFinanceInvoiceListItem),
    };
  }

  async getInvoiceById(id: string): Promise<FinanceInvoiceDetail> {
    const res = await this.api.get<Record<string, unknown>>(FINANCE_ENDPOINTS.INVOICE_DETAIL(id));
    return normalizeFinanceInvoiceDetail(res ?? {});
  }

  issueInvoice(input: IssueFinanceInvoiceInput): Promise<{ id: string }> {
    const { idempotencyKey, ...payload } = input;
    const options = idempotencyKey ? { idempotencyKey } : undefined;
    return this.api.post(FINANCE_ENDPOINTS.INVOICES, payload, undefined, options);
  }

  async getPayments(filter?: FinanceListFilter): Promise<FinancePagedResult<FinancePayment>> {
    const res = await this.api.get<FinancePagedResult<Record<string, unknown>>>(
      `${FINANCE_ENDPOINTS.PAYMENTS}?${buildListQuery(filter)}`,
    );
    return {
      ...res,
      items: (res?.items ?? []).map(normalizeFinancePayment),
    };
  }

  async recordPayment(input: RecordFinancePaymentInput): Promise<FinancePayment> {
    const { idempotencyKey, ...payload } = input;
    const options = idempotencyKey ? { idempotencyKey } : undefined;
    const res = await this.api.post<Record<string, unknown>>(
      FINANCE_ENDPOINTS.PAYMENTS,
      payload,
      undefined,
      options,
    );
    return normalizeFinancePayment(res ?? {});
  }

  allocatePayment(
    paymentId: string,
    input: AllocateFinancePaymentInput,
  ): Promise<FinancePaymentAllocation> {
    const { idempotencyKey, lineAllocations, ...basePayload } = input;
    const payload =
      lineAllocations && lineAllocations.length > 0
        ? { ...basePayload, lineAllocations }
        : basePayload;
    const options = idempotencyKey ? { idempotencyKey } : undefined;
    return this.api.post(
      FINANCE_ENDPOINTS.PAYMENT_ALLOCATIONS(paymentId),
      payload,
      undefined,
      options,
    );
  }

  issueReceipt(paymentId: string, idempotencyKey: string): Promise<FinancePaymentReceipt> {
    const options = idempotencyKey ? { idempotencyKey } : undefined;
    return this.api.post(
      FINANCE_ENDPOINTS.PAYMENT_RECEIPTS(paymentId),
      { notes: null },
      undefined,
      options,
    );
  }

  refundPayment(
    paymentId: string,
    input: RefundFinancePaymentInput,
  ): Promise<FinancePaymentRefund> {
    const { idempotencyKey, lineRefunds, ...basePayload } = input;
    const payload =
      lineRefunds && lineRefunds.length > 0 ? { ...basePayload, lineRefunds } : basePayload;
    const options = idempotencyKey ? { idempotencyKey } : undefined;
    return this.api.post(FINANCE_ENDPOINTS.PAYMENT_REFUNDS(paymentId), payload, undefined, options);
  }

  async getPaymentTimeline(paymentId: string): Promise<FinancePaymentTimeline> {
    const res = await this.api.get<Record<string, unknown>>(
      FINANCE_ENDPOINTS.PAYMENT_TIMELINE(paymentId),
    );
    return normalizeFinancePaymentTimeline(res ?? {});
  }

  getSummary(filter?: FinanceAnalyticsFilter): Promise<FinanceSummaryResponse> {
    return this.api.get(`${FINANCE_ENDPOINTS.ANALYTICS_SUMMARY}${buildAnalyticsQuery(filter)}`);
  }

  async getTrend(filter?: FinanceAnalyticsFilter): Promise<FinanceTrendBucket[]> {
    const res = await this.api.get<{ buckets?: FinanceTrendBucket[] }>(
      `${FINANCE_ENDPOINTS.ANALYTICS_TREND}${buildAnalyticsQuery(filter)}`,
    );
    return res?.buckets ?? [];
  }

  async getByResource(filter?: FinanceAnalyticsFilter): Promise<FinanceResourcePerformance[]> {
    const res = await this.api.get<{ items?: FinanceResourcePerformance[] }>(
      `${FINANCE_ENDPOINTS.ANALYTICS_BY_RESOURCE}${buildAnalyticsQuery(filter, false)}`,
    );
    return res?.items ?? [];
  }

  async getByTimeOfDay(filter?: FinanceAnalyticsFilter): Promise<FinanceTimeOfDayBucket[]> {
    const res = await this.api.get<{ items?: FinanceTimeOfDayBucket[] }>(
      `${FINANCE_ENDPOINTS.ANALYTICS_BY_TIME}${buildAnalyticsQuery(filter)}`,
    );
    return res?.items ?? [];
  }

  async getPaymentMethods(filter?: FinanceAnalyticsFilter): Promise<FinancePaymentMethodItem[]> {
    const res = await this.api.get<{ items?: FinancePaymentMethodItem[] }>(
      `${FINANCE_ENDPOINTS.ANALYTICS_PAYMENT_METHODS}${buildAnalyticsQuery(filter)}`,
    );
    return res?.items ?? [];
  }
}
