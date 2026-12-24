import type { IApiService } from "@core/interfaces/api.interface";
import { V1 } from "@core/config/api-endpoints/_shared";
import type { IProjectsService } from "../../domain/interfaces/IProjectsService";
import type {
  ConstructionSiteDto,
  HrmsProjectDto,
  HrmsProjectListResponse,
  ProjectStaffAssignmentDto,
} from "../models/ProjectsModels";

export class ProjectsService implements IProjectsService {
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
    return this.api.post<HrmsProjectDto>(`${V1}/projects/${encodeURIComponent(id)}/status`, {
      status,
    });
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
    return this.api.put<ConstructionSiteDto>(
      `${V1}/construction-sites/${encodeURIComponent(id)}`,
      payload,
    );
  }
  deleteSite(id: string) {
    return this.api.delete<void>(`${V1}/construction-sites/${encodeURIComponent(id)}`);
  }
  listAssignments(projectId: string) {
    return this.api.get<ProjectStaffAssignmentDto[]>(
      `${V1}/projects/${encodeURIComponent(projectId)}/assignments`,
    );
  }
  assignStaff(payload: Record<string, unknown>) {
    return this.api.post<ProjectStaffAssignmentDto>(`${V1}/projects/assignments`, payload);
  }
  endAssignment(assignmentId: string, effectiveTo: string, notes?: string) {
    return this.api.post<ProjectStaffAssignmentDto>(
      `${V1}/projects/assignments/${encodeURIComponent(assignmentId)}/end`,
      { effectiveTo, notes },
    );
  }
  gpsCheckIn(payload: Record<string, unknown>) {
    return this.api.post<Record<string, unknown>>(`${V1}/attendance/gps/check-in`, payload);
  }
  gpsCheckOut(payload: Record<string, unknown>) {
    return this.api.post<Record<string, unknown>>(`${V1}/attendance/gps/check-out`, payload);
  }
}
