/**
 * OrganizationCore Module DI Container
 *
 * Provides dependency injection for OrganizationCore sub-modules.
 *
 * Clean Architecture Pattern:
 * - Services wrap IApiService (API calls only)
 * - Repositories use Services and map Models -> Entities
 * - ViewModels use Repositories
 */
import { getModuleApiService } from "@/core/services/api-factory";
import { DepartmentService } from "./departments/src/data/services/DepartmentService";
import { DepartmentRepository } from "./departments/src/data/repositories/DepartmentRepository";
import type { IDepartmentService } from "./departments/src/domain/interfaces/IDepartmentService";
import type { IDepartmentRepository } from "./departments/src/domain/interfaces/IDepartmentRepository";
import { TeamService } from "./teams/src/data/services/TeamService";
import { TeamRepository } from "./teams/src/data/repositories/TeamRepository";
import type { ITeamService } from "./teams/src/domain/interfaces/ITeamService";
import type { ITeamRepository } from "./teams/src/domain/interfaces/ITeamRepository";

export interface OrganizationCoreContainer {
  departmentService: IDepartmentService;
  departmentRepository: IDepartmentRepository;
  teamService: ITeamService;
  teamRepository: ITeamRepository;
}

let _container: OrganizationCoreContainer | null = null;

export function getOrganizationCoreContainer(): OrganizationCoreContainer {
  if (!_container) {
    const apiService = getModuleApiService("ORGANIZATIONCORE");
    const departmentService = new DepartmentService(apiService);
    const departmentRepository = new DepartmentRepository(departmentService);
    const teamService = new TeamService(apiService);
    const teamRepository = new TeamRepository(teamService);

    _container = {
      departmentService,
      departmentRepository,
      teamService,
      teamRepository,
    };
  }
  return _container;
}

export const organizationCoreContainer = {
  get departmentService() {
    return getOrganizationCoreContainer().departmentService;
  },
  get departmentRepository() {
    return getOrganizationCoreContainer().departmentRepository;
  },
  get teamService() {
    return getOrganizationCoreContainer().teamService;
  },
  get teamRepository() {
    return getOrganizationCoreContainer().teamRepository;
  },
};
