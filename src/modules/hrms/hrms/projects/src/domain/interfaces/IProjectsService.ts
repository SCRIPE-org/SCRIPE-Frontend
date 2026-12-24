import type {
  ConstructionSiteDto,
  HrmsProjectDto,
  HrmsProjectListResponse,
  ProjectStaffAssignmentDto,
} from "../entities/ProjectsEntities";

export interface IProjectsService {
  listProjects(params?: {
    search?: string;
    status?: number;
    page?: number;
    pageSize?: number;
  }): Promise<HrmsProjectListResponse>;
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
  endAssignment(
    assignmentId: string,
    effectiveTo: string,
    notes?: string,
  ): Promise<ProjectStaffAssignmentDto>;
  gpsCheckIn(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
  gpsCheckOut(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
}
