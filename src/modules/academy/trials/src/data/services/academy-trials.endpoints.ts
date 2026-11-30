import { V1 } from "@core/config/api-endpoints/_shared";

/**
 * Endpoint definitions for Academy skill trials, active sport rubrics, and decisions.
 */
export const ACADEMY_TRIALS_ENDPOINTS = {
  GET_RUBRIC: (sportId?: string, sportCode?: string) => {
    const params = new URLSearchParams();
    if (sportId) params.append("sportId", sportId);
    if (sportCode) params.append("sportCode", sportCode);
    const query = params.toString();
    return `${V1}/academy/trials/rubric${query ? `?${query}` : ""}`;
  },
  LIST: (offeringId?: string, athleteId?: string, status?: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (offeringId) params.append("offeringId", offeringId);
    if (athleteId) params.append("athleteId", athleteId);
    if (branchId) params.append("branchId", branchId);
    if (status) params.append("status", status);
    const query = params.toString();
    return `${V1}/academy/trials${query ? `?${query}` : ""}`;
  },
  GET_BY_ID: (id: string) => `${V1}/academy/trials/${encodeURIComponent(id)}`,
  CREATE: () => `${V1}/academy/trials`,
  EVALUATE: (id: string) => `${V1}/academy/trials/${encodeURIComponent(id)}/evaluation`,
  DECIDE: (id: string) => `${V1}/academy/trials/${encodeURIComponent(id)}/decision`,
} as const;
