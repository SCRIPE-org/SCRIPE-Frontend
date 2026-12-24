import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@core/config/api-endpoints/_shared";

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

export interface IProjectsRepository {
  listProjects(params?: { search?: string; status?: number; page?: number; pageSize?: number }): Promise<HrmsProjectListResponse>;
  createProject(payload: Record<string, unknown>): Promise<HrmsProjectDto>;
  updateProject(id: string, payload: Record<string, unknown>): Promise<HrmsProjectDto>;
  changeProjectStatus(id: string, status: number): Promise<HrmsProjectDto>;
  deleteProject(id: string): Promise<void>;
  listSites(projectId?: string): Promise<ConstructionSiteDto[]>;
  createSite(payload: Record<string, unknown>): Promise<ConstructionSiteDto>;
  updateSite(id: string, payload: Record<string, unknown>): Promise<ConstructionSiteDto>;
  deleteSite(id: string): Promise<void>;
  listAssignments(projectId: string): Promise<ProjectStaffAssignmentDto[]>;
  assignStaff(payload: Record<string, unknown>): Promise<ProjectStaffAssignmentDto>;
  endAssignment(assignmentId: string, effectiveTo: string, notes?: string): Promise<ProjectStaffAssignmentDto>;
  gpsCheckIn(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  gpsCheckOut(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
}

export class ProjectsService {
  constructor(private readonly api: IApiService) {}

  listProjects(params?: { search?: string; status?: number; page?: number; pageSize?: number }) {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.status !== undefined) q.set("status", String(params.status));
    q.set("page", String(params?.page ?? 1));
    q.set("pageSize", String(params?.pageSize ?? 50));
    return this.api.get<HrmsProjectListResponse>(`${V1}/projects?${q.toString()}`);
  }
  createProject(payload: Record<string, unknown>) {
    return this.api.post<HrmsProjectDto>(`${V1}/projects`, payload);
  }
  updateProject(id: string, payload: Record<string, unknown>) {
    return this.api.put<HrmsProjectDto>(`${V1}/projects/${encodeURIComponent(id)}`, payload);
  }
  changeProjectStatus(id: string, status: number) {
    return this.api.post<HrmsProjectDto>(`${V1}/projects/${encodeURIComponent(id)}/status`, { status });
  }
  deleteProject(id: string) {
    return this.api.delete<void>(`${V1}/projects/${encodeURIComponent(id)}`);
  }
  listSites(projectId?: string) {
    const q = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
    return this.api.get<ConstructionSiteDto[]>(`${V1}/construction-sites${q}`);
  }
  createSite(payload: Record<string, unknown>) {
    return this.api.post<ConstructionSiteDto>(`${V1}/construction-sites`, payload);
  }
  updateSite(id: string, payload: Record<string, unknown>) {
    return this.api.put<ConstructionSiteDto>(`${V1}/construction-sites/${encodeURIComponent(id)}`, payload);
  }
  deleteSite(id: string) {
    return this.api.delete<void>(`${V1}/construction-sites/${encodeURIComponent(id)}`);
  }
  listAssignments(projectId: string) {
    return this.api.get<ProjectStaffAssignmentDto[]>(`${V1}/projects/${encodeURIComponent(projectId)}/assignments`);
  }
  assignStaff(payload: Record<string, unknown>) {
    return this.api.post<ProjectStaffAssignmentDto>(`${V1}/projects/assignments`, payload);
  }
  endAssignment(assignmentId: string, effectiveTo: string, notes?: string) {
    return this.api.post<ProjectStaffAssignmentDto>(`${V1}/projects/assignments/${encodeURIComponent(assignmentId)}/end`, { effectiveTo, notes });
  }
  gpsCheckIn(payload: Record<string, unknown>) {
    return this.api.post<Record<string, unknown>>(`${V1}/attendance/gps/check-in`, payload);
  }
  gpsCheckOut(payload: Record<string, unknown>) {
    return this.api.post<Record<string, unknown>>(`${V1}/attendance/gps/check-out`, payload);
  }
}

export class ProjectsRepository implements IProjectsRepository {
  constructor(private readonly service: ProjectsService) {}
  listProjects(params?: { search?: string; status?: number; page?: number; pageSize?: number }) {
    return this.service.listProjects(params);
  }
  createProject(payload: Record<string, unknown>) { return this.service.createProject(payload); }
  updateProject(id: string, payload: Record<string, unknown>) { return this.service.updateProject(id, payload); }
  changeProjectStatus(id: string, status: number) { return this.service.changeProjectStatus(id, status); }
  deleteProject(id: string) { return this.service.deleteProject(id); }
  listSites(projectId?: string) { return this.service.listSites(projectId); }
  createSite(payload: Record<string, unknown>) { return this.service.createSite(payload); }
  updateSite(id: string, payload: Record<string, unknown>) { return this.service.updateSite(id, payload); }
  deleteSite(id: string) { return this.service.deleteSite(id); }
  listAssignments(projectId: string) { return this.service.listAssignments(projectId); }
  assignStaff(payload: Record<string, unknown>) { return this.service.assignStaff(payload); }
  endAssignment(assignmentId: string, effectiveTo: string, notes?: string) { return this.service.endAssignment(assignmentId, effectiveTo, notes); }
  gpsCheckIn(payload: Record<string, unknown>) { return this.service.gpsCheckIn(payload); }
  gpsCheckOut(payload: Record<string, unknown>) { return this.service.gpsCheckOut(payload); }
}
