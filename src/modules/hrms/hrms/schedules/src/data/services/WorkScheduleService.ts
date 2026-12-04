import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  WorkScheduleModel,
  type WorkScheduleJson,
  type WorkScheduleListResponseJson,
} from "../models/WorkScheduleModel";
import type {
  IWorkScheduleService,
  WorkScheduleListParams,
  WorkScheduleListResult,
} from "../../domain/interfaces/IWorkScheduleService";
import { WORK_SCHEDULE_ENDPOINTS } from "./work-schedule.endpoints";

export class WorkScheduleService implements IWorkScheduleService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: WorkScheduleListParams): Promise<WorkScheduleListResult> {
    const url = buildUrl(WORK_SCHEDULE_ENDPOINTS.LIST, {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      search: params.search,
      isActive: params.isActive,
    });

    const response = await this.api.get<WorkScheduleListResponseJson>(url);

    return {
      items: (response.items || []).map((json) => WorkScheduleModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<WorkScheduleModel> {
    const json = await this.api.get<WorkScheduleJson>(WORK_SCHEDULE_ENDPOINTS.BY_ID(id));
    return WorkScheduleModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(WORK_SCHEDULE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(WORK_SCHEDULE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(WORK_SCHEDULE_ENDPOINTS.DELETE(id));
  }
}
