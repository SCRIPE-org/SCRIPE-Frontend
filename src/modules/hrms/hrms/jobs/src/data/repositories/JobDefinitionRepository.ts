import type {
  IJobDefinitionRepository,
  JobDefinitionListParams,
} from "../../domain/interfaces/IJobDefinitionRepository";
import type { IJobDefinitionService } from "../../domain/interfaces/IJobDefinitionService";
import type { JobDefinition } from "../../domain/entities/JobDefinition";
import { JobDefinitionMapper } from "../mappers/JobDefinitionMapper";

export class JobDefinitionRepository implements IJobDefinitionRepository {
  constructor(private readonly service: IJobDefinitionService) {}

  async getAll(params: JobDefinitionListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => JobDefinitionMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<JobDefinition> {
    const model = await this.service.getById(id);
    return JobDefinitionMapper.toEntity(model);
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
