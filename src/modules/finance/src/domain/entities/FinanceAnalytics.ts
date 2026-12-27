/**
 * Paginated list container matching `PagedResult<T>`.
 */
export interface FinancePagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber?: number;
  pageSize?: number;
  totalPages?: number;
}

/**
 * Query filter parameters for Finance list endpoints (`customer-invoices` & `recorded-payments`).
 */
export interface FinanceListFilter {
  page?: number;
  pageSize?: number;
  reservationId?: string;
  payerContactId?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  branchId?: string;
  siteId?: string;
  departmentId?: string;
}

/**
 * Query filter parameters for Finance analytics endpoints.
 */
export interface FinanceAnalyticsFilter {
  dateFromUtc?: string;
  dateToUtc?: string;
  interval?: "hour" | "day";
  currencyCode?: string;
  resourceId?: string;
  facilityResourceProfileId?: string;
  branchId?: string;
  siteId?: string;
  departmentId?: string;
}

/**
 * Per-currency Finance KPI aggregation item.
 */
export interface FinanceSummaryItem {
  currencyCode: string;
  commercialValue: number;
  collected: number;
  collectedToday: number;
  outstanding: number;
  refunds: number;
  netCollected: number;
  openReceivablesCount: number;
  paymentsCount: number;
  unallocatedPaymentsCount: number;
  unallocatedPaymentsAmount: number;
}

/**
 * Aggregate Finance summary response across currencies.
 */
export interface FinanceSummaryResponse {
  items: FinanceSummaryItem[];
  primary: FinanceSummaryItem | null;
}

/**
 * Time-series revenue & cash collection bucket.
 */
export interface FinanceTrendBucket {
  bucketLabel: string;
  timestampUtc: string;
  commercialValue: number;
  collected: number;
  refunds: number;
  netCollected: number;
  currencyCode: string;
}

/**
 * Resource performance analytics item (populated when Venue resources exist).
 */
export interface FinanceResourcePerformance {
  resourceId: string;
  commercialValue: number;
  collected: number;
  outstanding: number;
  invoiceCount: number;
  paymentCount: number;
  currencyCode: string;
}

/**
 * Hourly booking/activity commercial distribution item.
 */
export interface FinanceTimeOfDayBucket {
  timeWindow: string;
  startHour: number;
  endHour: number;
  commercialValue: number;
  bookingCount: number;
  currencyCode: string;
}

/**
 * Payment tender breakdown item.
 */
export interface FinancePaymentMethodItem {
  method: string;
  amount: number;
  count: number;
  percentage: number;
  currencyCode: string;
}

/**
 * Lightweight scope lookup option for Branch / Site / Department pickers.
 */
export interface FinanceScopeOption {
  id: string;
  name: string;
  code: string | null;
}

/**
 * Lightweight Contact lookup option from Contacts for invoice/payment payers.
 */
export interface FinanceContactLookupOption {
  id: string;
  displayName: string;
  email: string | null;
}
