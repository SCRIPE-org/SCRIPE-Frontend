/** Authoritative settlement mode selected for a tenant reservation. */
export type CommercialSettlementMode =
  | "NativeFinance"
  | "ExternalSettlement"
  | "FreeNonCommercial";

/** Shared customer and reservation summary types consumed across Venue sub-modules. */
export interface CustomerSummary {
  id: string;
  type: string;
  displayName: string;
  name?: string;
  phone?: string;
  email?: string;
}

/** Shared summary projection for a customer's venue reservation. */
export interface CustomerReservationSummary {
  id: string;
  reservationNumber: string;
  status: string;
  resourceId: string;
  requestedStartUtc: string;
  requestedEndUtc: string;
  quantity: number;
  createdAt: string;
}

/** Paged reservation list returned for a customer profile. */
export interface PagedCustomerReservations {
  items: CustomerReservationSummary[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}
