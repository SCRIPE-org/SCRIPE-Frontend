import type { IProjectsRepository } from "../../domain/interfaces/IProjectsRepository";
import type { IProjectsService } from "../../domain/interfaces/IProjectsService";

export class ProjectsRepository implements IProjectsRepository {
  constructor(private readonly service: IProjectsService) {}

  listProjects(params?: { search?: string; status?: number; page?: number; pageSize?: number }) {
    return this.service.listProjects(params);
  }
  createProject(payload: Record<string, unknown>) {
    return this.service.createProject(payload);
  }
  updateProject(id: string, payload: Record<string, unknown>) {
    return this.service.updateProject(id, payload);
  }
  changeProjectStatus(id: string, status: number) {
    return this.service.changeProjectStatus(id, status);
  }
  deleteProject(id: string) {
    return this.service.deleteProject(id);
  }
  listSites(projectId?: string) {
    return this.service.listSites(projectId);
  }
  createSite(payload: Record<string, unknown>) {
    return this.service.createSite(payload);
  }
  updateSite(id: string, payload: Record<string, unknown>) {
    return this.service.updateSite(id, payload);
  }
  deleteSite(id: string) {
    return this.service.deleteSite(id);
  }
  listAssignments(projectId: string) {
    return this.service.listAssignments(projectId);
  }
  assignStaff(payload: Record<string, unknown>) {
    return this.service.assignStaff(payload);
  }
  endAssignment(assignmentId: string, effectiveTo: string, notes?: string) {
    return this.service.endAssignment(assignmentId, effectiveTo, notes);
  }
  gpsCheckIn(payload: Record<string, unknown>) {
    return this.service.gpsCheckIn(payload);
  }
  gpsCheckOut(payload: Record<string, unknown>) {
    return this.service.gpsCheckOut(payload);
  }
}
