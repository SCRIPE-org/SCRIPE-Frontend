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

export interface OrganizationCoreContainer {
  departmentService: IDepartmentService;
  departmentRepository: IDepartmentRepository;
}

let _container: OrganizationCoreContainer | null = null;

export function getOrganizationCoreContainer(): OrganizationCoreContainer {
  if (!_container) {
    const apiService = getModuleApiService("ORGANIZATIONCORE");
    const departmentService = new DepartmentService(apiService);
    const departmentRepository = new DepartmentRepository(departmentService);

    _container = {
      departmentService,
      departmentRepository,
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
};
