import type {
  DepartmentBranchOption,
  DepartmentPagedResult,
  IDepartmentRepository,
} from "../../domain/interfaces/IDepartmentRepository";
import type {
  CreateDepartmentPayload,
  DepartmentListParams,
  IDepartmentService,
  UpdateDepartmentPayload,
} from "../../domain/interfaces/IDepartmentService";
import type { Department } from "../../domain/entities/Department";
import { DepartmentMapper } from "../mappers/DepartmentMapper";

/**
 * Department Repository
 *
 * Bridges DepartmentService DTOs to immutable Department domain entities.
 */
export class DepartmentRepository implements IDepartmentRepository {
  constructor(private readonly service: IDepartmentService) {}

  async getAll(params: DepartmentListParams): Promise<DepartmentPagedResult> {
    const response = await this.service.getAll(params);
    const items = (response.items ?? []).map(DepartmentMapper.toEntity);
    const pageSize = response.pageSize || params.pageSize || 20;
    const page = response.pageNumber ?? response.page ?? params.page ?? 1;
    const totalCount = response.totalCount ?? items.length;
    const totalPages = response.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
      hasNextPage: response.hasNextPage ?? page < totalPages,
      hasPreviousPage: response.hasPreviousPage ?? page > 1,
    };
  }

  async getById(id: string): Promise<Department> {
    const dto = await this.service.getById(id);
    return DepartmentMapper.toEntity(dto);
  }

  async create(payload: CreateDepartmentPayload): Promise<string> {
    const res = await this.service.create(payload);
    return res.id;
  }

  async update(id: string, payload: UpdateDepartmentPayload): Promise<void> {
    await this.service.update(id, payload);
  }

  async setStatus(id: string, isActive: boolean): Promise<void> {
    await this.service.setStatus(id, isActive);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async getBranches(): Promise<DepartmentBranchOption[]> {
    const items = await this.service.getBranches();
    return items.map((b) => {
      const name = b.name ?? b.nameEn ?? b.nameAr ?? "Unnamed Branch";
      return {
        id: b.id,
        name,
        nameEn: b.nameEn ?? name,
        nameAr: b.nameAr ?? null,
        code: b.code ?? null,
        isActive: b.isActive ?? true,
      };
    });
  }
}
