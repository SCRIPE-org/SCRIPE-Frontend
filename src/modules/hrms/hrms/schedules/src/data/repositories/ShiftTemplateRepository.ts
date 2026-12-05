import type {
  IShiftTemplateRepository,
  PagedShiftTemplateResult,
} from "../../domain/interfaces/IShiftTemplateRepository";
import type {
  IShiftTemplateService,
  ShiftTemplateListParams,
} from "../../domain/interfaces/IShiftTemplateService";
import type { ShiftTemplate } from "../../domain/entities/ShiftTemplate";
import { ShiftTemplateMapper } from "../mappers/ShiftTemplateMapper";

export class ShiftTemplateRepository implements IShiftTemplateRepository {
  constructor(private readonly service: IShiftTemplateService) {}

  async getAll(params: ShiftTemplateListParams): Promise<PagedShiftTemplateResult> {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => ShiftTemplateMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ShiftTemplate> {
    const model = await this.service.getById(id);
    return ShiftTemplateMapper.toEntity(model);
  }

  async create(data: Record<string, unknown>): Promise<string> {
    const response = await this.service.create(data);
    return response.id;
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.service.update(id, data);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }
}
