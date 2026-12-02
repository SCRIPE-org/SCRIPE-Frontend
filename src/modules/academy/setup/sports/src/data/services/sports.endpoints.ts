import { V1 } from "@/core/config/api-endpoints/_shared";

export const ACADEMY_SPORTS_ENDPOINTS = {
  SETUP_SPORTS: () => `${V1}/academy/setup/sports`,
  ENABLE_SPORT: (sportId: string) =>
    `${V1}/academy/setup/sports/${encodeURIComponent(sportId)}/enable`,
  DISABLE_SPORT: (sportId: string) =>
    `${V1}/academy/setup/sports/${encodeURIComponent(sportId)}/disable`,
  DISCIPLINES: (sportId: string) =>
    `${V1}/sports/${encodeURIComponent(sportId)}/disciplines`,
} as const;
