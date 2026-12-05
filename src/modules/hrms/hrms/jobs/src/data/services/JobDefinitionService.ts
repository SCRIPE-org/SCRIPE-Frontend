import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  JobDefinitionModel,
  type JobDefinitionJson,
  type JobDefinitionListResponseJson,
} from "../models/JobDefinitionModel";
import type {
  IJobDefinitionService,
  JobDefinitionListResult,
} from "../../domain/interfaces/IJobDefinitionService";
import { JOB_ENDPOINTS } from "./job.endpoints";

export class JobDefinitionService implements IJobDefinitionService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
  }): Promise<JobDefinitionListResult> {
    const url = buildUrl(JOB_ENDPOINTS.DEFINITIONS_LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.isActive,
    });

    const response = await this.api.get<JobDefinitionListResponseJson>(url);

    return {
      items: (response.items || []).map((json) => JobDefinitionModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<JobDefinitionModel> {
    const json = await this.api.get<JobDefinitionJson>(JOB_ENDPOINTS.DEFINITIONS_BY_ID(id));
    return JobDefinitionModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(JOB_ENDPOINTS.DEFINITIONS_CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(JOB_ENDPOINTS.DEFINITIONS_UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(JOB_ENDPOINTS.DEFINITIONS_DELETE(id));
  }
}
