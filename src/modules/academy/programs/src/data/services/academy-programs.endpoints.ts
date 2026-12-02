import { V1 } from "@/core/config/api-endpoints/_shared";

export const ACADEMY_PROGRAMS_ENDPOINTS = {
  LIST: (
    sportId?: string,
    isPublishedOnly?: boolean,
    sortBy?: string,
    sortDirection?: "asc" | "desc"
  ) => {
    const params = new URLSearchParams();
    if (sportId) params.append("sportId", sportId);
    if (isPublishedOnly !== undefined)
      params.append("isPublishedOnly", String(isPublishedOnly));
    if (sortBy) {
      params.append("sortBy", sortBy);
      if (sortDirection) params.append("sortDirection", sortDirection);
    }
    const qs = params.toString();
    return `${V1}/academy/programs${qs ? `?${qs}` : ""}`;
  },
  GET_BY_ID: (id: string) => `${V1}/academy/programs/${encodeURIComponent(id)}`,
  CREATE: () => `${V1}/academy/programs`,
  PUBLISH: (id: string) => `${V1}/academy/programs/${encodeURIComponent(id)}/publish`,
  SPORTS: () => `${V1}/academy/sports`,
} as const;
