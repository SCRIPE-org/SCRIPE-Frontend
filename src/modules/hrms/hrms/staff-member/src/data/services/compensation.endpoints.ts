import { V1 } from "@/core/config/api-endpoints/_shared";

export const COMPENSATION_ENDPOINTS = {
  STAFF_COMPENSATION: (staffMemberId: string, asOfDate?: string) =>
    `${V1}/compensation/staff/${staffMemberId}${asOfDate ? `?asOfDate=${asOfDate}` : ""}`,
  HISTORY: (staffMemberId: string) => `${V1}/compensation/staff/${staffMemberId}/history`,
  REGISTER: `${V1}/compensation`,
  UPDATE: (id: string) => `${V1}/compensation/${id}`,
} as const;

