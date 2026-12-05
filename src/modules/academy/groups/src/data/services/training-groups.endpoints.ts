import { V1 } from "@core/config/api-endpoints/_shared";

/**
 * Endpoint definitions for Academy training groups, rosters, and coach assignments.
 */
export const TRAINING_GROUPS_ENDPOINTS = {
  LIST: (
    offeringId?: string,
    branchId?: string,
    status?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ) => {
    const params = new URLSearchParams();
    if (offeringId) params.append("offeringId", offeringId);
    if (branchId) params.append("branchId", branchId);
    if (status) params.append("status", status);
    if (sortBy) {
      params.append("sortBy", sortBy);
      if (sortDirection) params.append("sortDirection", sortDirection);
    }
    const qs = params.toString();
    return `${V1}/academy/groups${qs ? `?${qs}` : ""}`;
  },
  GET_BY_ID: (id: string) => `${V1}/academy/groups/${encodeURIComponent(id)}`,
  CREATE: () => `${V1}/academy/groups`,
  UPDATE: (id: string) => `${V1}/academy/groups/${encodeURIComponent(id)}`,
  ARCHIVE: (id: string) => `${V1}/academy/groups/${encodeURIComponent(id)}`,
  ROSTER: (id: string, activeOnly = true) =>
    `${V1}/academy/groups/${encodeURIComponent(id)}/roster?activeOnly=${activeOnly}`,
  AVAILABLE_COACHES: (sportId?: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (sportId) params.append("sportId", sportId);
    if (branchId) params.append("branchId", branchId);
    const qs = params.toString();
    return `${V1}/academy/groups/available-coaches${qs ? `?${qs}` : ""}`;
  },
  ASSIGN_ATHLETE: (id: string) => `${V1}/academy/groups/${encodeURIComponent(id)}/memberships`,
  REMOVE_ATHLETE: (id: string, membershipId: string, reason?: string) => {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : "";
    return `${V1}/academy/groups/${encodeURIComponent(id)}/memberships/${encodeURIComponent(membershipId)}${qs}`;
  },
  TRANSFER_ATHLETE: (id: string, membershipId: string) =>
    `${V1}/academy/groups/${encodeURIComponent(id)}/memberships/${encodeURIComponent(membershipId)}/transfer`,
  ASSIGN_COACH: (id: string) => `${V1}/academy/groups/${encodeURIComponent(id)}/coaches`,
  REMOVE_COACH: (id: string, coachId: string) =>
    `${V1}/academy/groups/${encodeURIComponent(id)}/coaches/${encodeURIComponent(coachId)}`,
} as const;
