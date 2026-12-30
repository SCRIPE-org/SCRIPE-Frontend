import { V1 } from "@/core/config/api-endpoints/_shared";

/**
 * Documentation for module export
 */
export const BOOKING_ENDPOINTS = {
  RESERVATIONS: `${V1}/Reservations`,
  RESERVATION_BY_ID: (id: string) => `${V1}/Reservations/${id}`,
  CONFIRM: (id: string) => `${V1}/Reservations/${id}/confirm`,
  CONFIRM_EXTERNAL_SETTLEMENT: (id: string) =>
    `${V1}/Reservations/${id}/confirm-external-settlement`,
  CHECK_IN: (id: string) => `${V1}/Reservations/${id}/check-in`,
  COMPLETE: (id: string) => `${V1}/Reservations/${id}/complete`,
  NO_SHOW: (id: string) => `${V1}/Reservations/${id}/no-show`,
  CANCEL: (id: string) => `${V1}/Reservations/${id}/cancel`,
  RESCHEDULE: (id: string) => `${V1}/Reservations/${id}/reschedule`,
  CHANGE_RESOURCE: (id: string) => `${V1}/Reservations/${id}/change-resource`,
  HOLDS: `${V1}/booking-holds`,
  CONTACTS: `${V1}/contacts`,
  CONTACT_BY_ID: (id: string) => `${V1}/contacts/${id}`,
  ORGANIZATIONS: `${V1}/contacts/organizations`,
  PEOPLE: `${V1}/contacts/people`,
  CONTACT_POINTS: `${V1}/contact-points`,
} as const;
