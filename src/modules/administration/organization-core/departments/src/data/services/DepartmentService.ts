import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  CreateDepartmentPayload,
  DepartmentListParams,
  IDepartmentService,
  UpdateDepartmentPayload,
} from "../../domain/interfaces/IDepartmentService";
import type {
  BranchListResponseDto,
  BranchOptionDto,
  DepartmentDto,
  DepartmentListResponseDto,
} from "../models/DepartmentModel";
import { DEPARTMENT_ENDPOINTS } from "./department.endpoints";

/**
 * Department API Service
 *
 * Handles HTTP communication for OrganizationCore Departments and Branches.
 */
export class DepartmentService implements IDepartmentService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: DepartmentListParams): Promise<DepartmentListResponseDto> {
    const url = buildUrl(DEPARTMENT_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search?.trim() || undefined,
      branchId: params.branchId || undefined,
      isActive: params.isActive,
    });
    return this.api.get<DepartmentListResponseDto>(url);
  }

  async getById(id: string): Promise<DepartmentDto> {
    return this.api.get<DepartmentDto>(DEPARTMENT_ENDPOINTS.BY_ID(id));
  }

  async create(payload: CreateDepartmentPayload): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(DEPARTMENT_ENDPOINTS.CREATE, payload);
  }

  async update(id: string, payload: UpdateDepartmentPayload): Promise<void> {
    await this.api.put(DEPARTMENT_ENDPOINTS.UPDATE(id), payload);
  }

  async setStatus(id: string, isActive: boolean): Promise<void> {
    await this.api.patch(DEPARTMENT_ENDPOINTS.STATUS(id), { isActive });
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(DEPARTMENT_ENDPOINTS.DELETE(id));
  }

  async getBranches(): Promise<BranchOptionDto[]> {
    const url = buildUrl(DEPARTMENT_ENDPOINTS.BRANCHES, { page: 1, pageSize: 100 });
    const response = await this.api.get<BranchListResponseDto>(url);
    return response.items ?? [];
  }
}
