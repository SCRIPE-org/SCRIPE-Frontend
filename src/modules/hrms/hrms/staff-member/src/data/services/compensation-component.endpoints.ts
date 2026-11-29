import { V1 } from "@/core/config/api-endpoints/_shared";

export const COMPENSATION_COMPONENT_ENDPOINTS = {
  LIST: (staffMemberId: string, category?: string, activeOnly?: boolean) => {
    const params = new URLSearchParams();
    if (category) params.append("category", category);
    if (activeOnly) params.append("activeOnly", "true");
    const query = params.toString();
    return `${V1}/compensation-components/staff/${staffMemberId}${query ? `?${query}` : ""}`;
  },
  SUMMARY: (staffMemberId: string, asOfDate?: string) =>
    `${V1}/compensation-components/staff/${staffMemberId}/summary${asOfDate ? `?asOfDate=${asOfDate}` : ""}`,
  CREATE: `${V1}/compensation-components`,
  UPDATE: (id: string) => `${V1}/compensation-components/${id}`,
  REVISE: (id: string) => `${V1}/compensation-components/${id}/revise`,
  CANCEL: (id: string) => `${V1}/compensation-components/${id}/cancel`,
} as const;

