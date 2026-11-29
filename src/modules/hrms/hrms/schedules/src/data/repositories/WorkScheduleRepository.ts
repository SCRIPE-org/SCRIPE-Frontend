import type {
  IWorkScheduleRepository,
  PagedWorkScheduleResult,
} from "../../domain/interfaces/IWorkScheduleRepository";
import type {
  IWorkScheduleService,
  WorkScheduleListParams,
} from "../../domain/interfaces/IWorkScheduleService";
import type { WorkSchedule } from "../../domain/entities/WorkSchedule";
import { WorkScheduleMapper } from "../mappers/WorkScheduleMapper";

export class WorkScheduleRepository implements IWorkScheduleRepository {
  constructor(private readonly service: IWorkScheduleService) {}

  async getAll(params: WorkScheduleListParams): Promise<PagedWorkScheduleResult> {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => WorkScheduleMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<WorkSchedule> {
    const model = await this.service.getById(id);
    return WorkScheduleMapper.toEntity(model);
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
