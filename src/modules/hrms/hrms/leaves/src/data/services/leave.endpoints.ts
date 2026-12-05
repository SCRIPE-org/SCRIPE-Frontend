import { V1 } from "@/core/config/api-endpoints/_shared";

export const LEAVE_ENDPOINTS = {
  // Leave Types
  TYPES: `${V1}/leave-types`,
  TYPE_BY_ID: (id: string) => `${V1}/leave-types/${id}`,
  SEED_DEFAULT_TYPES: `${V1}/leave-types/seed-defaults`,

  // Public Holidays
  HOLIDAYS: `${V1}/public-holidays`,
  HOLIDAY_BY_ID: (id: string) => `${V1}/public-holidays/${id}`,

  // Leave Balances
  BALANCES: `${V1}/leave-balances`,
  STAFF_BALANCE: (staffId: string) => `${V1}/leave-balances/staff/${staffId}`,
  STAFF_MOVEMENTS: (staffId: string) => `${V1}/leave-balances/staff/${staffId}/movements`,
  ADJUST_BALANCE: (staffId: string) => `${V1}/leave-balances/staff/${staffId}/adjust`,
  SET_OPENING: (staffId: string) => `${V1}/leave-balances/staff/${staffId}/opening`,
  CALCULATE_ENTITLEMENT: (staffId: string) =>
    `${V1}/leave-balances/staff/${staffId}/calculate-entitlement`,
  PREVIEW_ENTITLEMENT: (staffId: string) =>
    `${V1}/leave-balances/staff/${staffId}/preview-entitlement`,

  // Leave Requests
  REQUESTS: `${V1}/leave-requests`,
  REQUEST_BY_ID: (id: string) => `${V1}/leave-requests/${id}`,
  APPROVE_REQUEST: (id: string) => `${V1}/leave-requests/${id}/approve`,
  REJECT_REQUEST: (id: string) => `${V1}/leave-requests/${id}/reject`,
  CANCEL_REQUEST: (id: string) => `${V1}/leave-requests/${id}/cancel`,

  // Sprint 03: Calculation, Reconciliation, Carryover, Settlement & Reports
  CALCULATE_WORKING_DAYS: `${V1}/leave-requests/calculate-working-days`,
  CARRYOVER: `${V1}/leave-balances/carryover`,
  SETTLEMENT: `${V1}/leave-balances/settlement`,
  REPORTS_SUMMARY: `${V1}/leave-reports/summary`,
  REPORTS_UPCOMING: `${V1}/leave-reports/upcoming`,
} as const;
