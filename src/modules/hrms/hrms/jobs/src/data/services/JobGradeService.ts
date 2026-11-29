import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  JobGradeModel,
  type JobGradeJson,
  type JobGradeListResponseJson,
} from "../models/JobGradeModel";
import type {
  IJobGradeService,
  JobGradeListResult,
} from "../../domain/interfaces/IJobGradeService";
import { JOB_ENDPOINTS } from "./job.endpoints";

export class JobGradeService implements IJobGradeService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
  }): Promise<JobGradeListResult> {
    const url = buildUrl(JOB_ENDPOINTS.GRADES_LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.isActive,
    });

    const response = await this.api.get<JobGradeListResponseJson>(url);

    return {
      items: (response.items || []).map((json) => JobGradeModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<JobGradeModel> {
    const json = await this.api.get<JobGradeJson>(JOB_ENDPOINTS.GRADES_BY_ID(id));
    return JobGradeModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(JOB_ENDPOINTS.GRADES_CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(JOB_ENDPOINTS.GRADES_UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(JOB_ENDPOINTS.GRADES_DELETE(id));
  }
}
