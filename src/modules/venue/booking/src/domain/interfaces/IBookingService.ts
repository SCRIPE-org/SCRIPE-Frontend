import type {
  BookingHoldResult,
  BookingBusinessIntent,
  ChangeReservationResourceInput,
  ConfirmBookingOptions,
  ConfirmBookingResult,
  ConfirmExternalSettlementInput,
  CreateBookingDraftInput,
  ReservationDetails,
  ReservationLifecycleResult,
  RescheduleReservationInput,
} from "../entities/Booking";

import type {
  CustomerReservationSummary,
  PagedCustomerReservations,
} from "@modules/venue/shared";
export type { CustomerReservationSummary, PagedCustomerReservations };

/**
 * Documentation for module export
 */
export interface IBookingService {
  getOrCreateBusinessIntent(
    fingerprint: string,
    confirmationFingerprint?: string,
  ): Promise<BookingBusinessIntent>;
  clearBusinessIntent(): void;
  recordBusinessHoldExpiry(
    draftIdempotencyKey: string,
    holdIdempotencyKey: string,
    expiresAtUtc: string,
  ): void;
  createDraft(input: CreateBookingDraftInput): Promise<{ id: string }>;
  createHold(reservationId: string, idempotencyKey: string): Promise<BookingHoldResult>;
  confirm(
    reservationId: string,
    idempotencyKey: string,
    priceQuoteIdOrOptions?: string | ConfirmBookingOptions,
  ): Promise<ConfirmBookingResult>;
  confirmExternalSettlement(
    reservationId: string,
    input: ConfirmExternalSettlementInput,
  ): Promise<ReservationDetails>;
  checkIn(reservationId: string, idempotencyKey: string): Promise<ReservationLifecycleResult>;
  complete(reservationId: string, idempotencyKey: string): Promise<ReservationLifecycleResult>;
  markNoShow(
    reservationId: string,
    idempotencyKey: string,
    reason: string,
  ): Promise<ReservationLifecycleResult>;
  cancel(
    reservationId: string,
    idempotencyKey: string,
    reason: string,
  ): Promise<ReservationLifecycleResult>;
  reschedule(
    reservationId: string,
    input: RescheduleReservationInput,
  ): Promise<ReservationLifecycleResult>;
  changeResource(
    reservationId: string,
    input: ChangeReservationResourceInput,
  ): Promise<ReservationLifecycleResult>;
  getReservation(reservationId: string): Promise<ReservationDetails>;
  getCustomerReservations(
    customerPartyId: string,
    page?: number,
    pageSize?: number,
  ): Promise<PagedCustomerReservations>;
}
