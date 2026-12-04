import type {
  IJobGradeRepository,
  JobGradeListParams,
} from "../../domain/interfaces/IJobGradeRepository";
import type { IJobGradeService } from "../../domain/interfaces/IJobGradeService";
import type { JobGrade } from "../../domain/entities/JobGrade";
import { JobGradeMapper } from "../mappers/JobGradeMapper";

export class JobGradeRepository implements IJobGradeRepository {
  constructor(private readonly service: IJobGradeService) {}

  async getAll(params: JobGradeListParams) {
    const result = await this.service.getAll(params);

    return {
      items: result.items.map((model) => JobGradeMapper.toEntity(model)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<JobGrade> {
    const model = await this.service.getById(id);
    return JobGradeMapper.toEntity(model);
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
