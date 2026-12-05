import { V1 } from "@core/config/api-endpoints/_shared";

/**
 * Endpoint definitions for Academy athletes, guardians, QR passes, and public verification cards.
 */
export const ACADEMY_ATHLETES_ENDPOINTS = {
  LIST: (
    branchId?: string,
    sportId?: string,
    search?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ) => {
    const params = new URLSearchParams();
    if (branchId) params.append("branchId", branchId);
    if (sportId) params.append("sportId", sportId);
    if (search) params.append("search", search);
    if (sortBy) {
      params.append("sortBy", sortBy);
      if (sortDirection) params.append("sortDirection", sortDirection);
    }
    const query = params.toString();
    return `${V1}/academy/athletes${query ? `?${query}` : ""}`;
  },
  GET_BY_ID: (id: string) => `${V1}/academy/athletes/${encodeURIComponent(id)}`,
  GET_QR: (id: string) => `${V1}/academy/athletes/${encodeURIComponent(id)}/qr`,
  ROTATE_QR: (id: string) => `${V1}/academy/athletes/${encodeURIComponent(id)}/qr/rotate`,
  GET_CARD: (cardToken: string) => `${V1}/academy/athletes/card/${encodeURIComponent(cardToken)}`,
  GUARDIANS: (query?: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (query) params.append("query", query);
    if (branchId) params.append("branchId", branchId);
    const qs = params.toString();
    return `${V1}/academy/athletes/guardians${qs ? `?${qs}` : ""}`;
  },
  REGISTER_CHILD: () => `${V1}/academy/athletes/child`,
  REGISTER_ADULT: () => `${V1}/academy/athletes/adult`,
  LINK_SIBLING: () => `${V1}/academy/athletes/sibling`,
  ADD_PARTICIPATION: (id: string) =>
    `${V1}/academy/athletes/${encodeURIComponent(id)}/participations`,
  SPORTS: () => `${V1}/academy/sports`,
} as const;
