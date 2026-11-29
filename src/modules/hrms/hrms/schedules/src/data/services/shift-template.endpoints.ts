import { V1 } from "@/core/config/api-endpoints/_shared";

export const SHIFT_TEMPLATE_ENDPOINTS = {
  LIST: `${V1}/shift-templates`,
  BY_ID: (id: string) => `${V1}/shift-templates/${id}`,
  CREATE: `${V1}/shift-templates`,
  UPDATE: (id: string) => `${V1}/shift-templates/${id}`,
  DELETE: (id: string) => `${V1}/shift-templates/${id}`,
} as const;
