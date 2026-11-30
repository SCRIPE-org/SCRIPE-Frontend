import { V1 } from "@core/config/api-endpoints/_shared";

/**
 * Endpoint definitions for Academy athlete enrollments and finance/activation transitions.
 */
export const ACADEMY_ENROLLMENTS_ENDPOINTS = {
  LIST: (offeringId?: string, athleteId?: string, status?: string, billingStatus?: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (offeringId) params.append("offeringId", offeringId);
    if (athleteId) params.append("athleteId", athleteId);
    if (branchId) params.append("branchId", branchId);
    if (status) params.append("status", status);
    if (billingStatus) params.append("billingStatus", billingStatus);
    const query = params.toString();
    return `${V1}/academy/enrollments${query ? `?${query}` : ""}`;
  },
  GET_BY_ID: (id: string) => `${V1}/academy/enrollments/${encodeURIComponent(id)}`,
  CREATE: () => `${V1}/academy/enrollments`,
  FINANCE_HANDOFF: (id: string) => `${V1}/academy/enrollments/${encodeURIComponent(id)}/finance-handoff`,
  ACTIVATE: (id: string) => `${V1}/academy/enrollments/${encodeURIComponent(id)}/activate`,
  WITHDRAW: (id: string) => `${V1}/academy/enrollments/${encodeURIComponent(id)}/withdraw`,
} as const;
