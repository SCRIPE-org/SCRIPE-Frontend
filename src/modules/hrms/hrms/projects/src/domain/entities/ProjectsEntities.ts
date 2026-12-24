export interface HrmsProjectDto {
  id: string;
  code: string;
  name: string;
  nameAr?: string | null;
  description?: string | null;
  clientName?: string | null;
  contractReference?: string | null;
  status: number;
  branchId?: string | null;
  departmentId?: string | null;
  projectManagerStaffId?: string | null;
  projectManagerName?: string | null;
  startDate?: string | null;
  plannedEndDate?: string | null;
  actualEndDate?: string | null;
  budgetAmount?: number | null;
  currency: string;
  siteCount: number;
  activeAssignmentsCount: number;
  createdAt: string;
  updatedAt?: string | null;
}

export interface ConstructionSiteDto {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  code: string;
  name: string;
  nameAr?: string | null;
  address?: string | null;
  city?: string | null;
  organizationSiteId?: string | null;
  branchId?: string | null;
  siteSupervisorStaffId?: string | null;
  siteSupervisorName?: string | null;
  status: number;
  latitude?: number | null;
  longitude?: number | null;
  geofenceRadiusMeters: number;
  requireGeofenceCheck: boolean;
  timeZone: string;
  createdAt: string;
}

export interface ProjectStaffAssignmentDto {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  constructionSiteId?: string | null;
  constructionSiteName?: string | null;
  staffMemberId: string;
  employeeCode: string;
  staffMemberName: string;
  roleOnProject?: string | null;
  allocationPercentage: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isPrimary: boolean;
  isActive: boolean;
  notes?: string | null;
}

export interface HrmsProjectListResponse {
  items: HrmsProjectDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}
