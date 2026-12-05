import { V1 } from "@/core/config/api-endpoints/_shared";

export const HRMS_OVERVIEW_ENDPOINTS = {
  OVERVIEW: (asOfDate?: string, branchId?: string) => {
    const params = new URLSearchParams();
    if (asOfDate) params.append("asOfDate", asOfDate);
    if (branchId) params.append("branchId", branchId);
    const query = params.toString();
    return `${V1}/hrms-overview${query ? `?${query}` : ""}`;
  },
  WORKFORCE_CENSUS: (
    page = 1,
    pageSize = 20,
    search?: string,
    branchId?: string,
    departmentId?: string,
    status?: string,
  ) => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
    });
    if (search) params.append("search", search);
    if (branchId) params.append("branchId", branchId);
    if (departmentId) params.append("departmentId", departmentId);
    if (status) params.append("status", status);
    return `${V1}/hrms-reports/workforce-census?${params.toString()}`;
  },
  EXPIRING_CONTRACTS: (page = 1, pageSize = 20, daysAhead = 60, branchId?: string) => {
    const params = new URLSearchParams({
      page: page.toString(),
      pageSize: pageSize.toString(),
      daysAhead: daysAhead.toString(),
    });
    if (branchId) params.append("branchId", branchId);
    return `${V1}/hrms-reports/expiring-contracts?${params.toString()}`;
  },
} as const;
