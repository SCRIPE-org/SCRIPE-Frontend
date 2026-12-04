import { V1 } from "@/core/config/api-endpoints/_shared";

export const WORK_SCHEDULE_ENDPOINTS = {
  LIST: `${V1}/work-schedules`,
  BY_ID: (id: string) => `${V1}/work-schedules/${id}`,
  CREATE: `${V1}/work-schedules`,
  UPDATE: (id: string) => `${V1}/work-schedules/${id}`,
  DELETE: (id: string) => `${V1}/work-schedules/${id}`,
} as const;
