import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  ShiftTemplateModel,
  type ShiftTemplateJson,
  type ShiftTemplateListResponseJson,
} from "../models/ShiftTemplateModel";
import type {
  IShiftTemplateService,
  ShiftTemplateListParams,
  ShiftTemplateListResult,
} from "../../domain/interfaces/IShiftTemplateService";
import { SHIFT_TEMPLATE_ENDPOINTS } from "./shift-template.endpoints";

export class ShiftTemplateService implements IShiftTemplateService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: ShiftTemplateListParams): Promise<ShiftTemplateListResult> {
    const url = buildUrl(SHIFT_TEMPLATE_ENDPOINTS.LIST, {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      search: params.search,
      isActive: params.isActive,
    });

    const response = await this.api.get<ShiftTemplateListResponseJson>(url);

    return {
      items: (response.items || []).map((json) => ShiftTemplateModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ShiftTemplateModel> {
    const json = await this.api.get<ShiftTemplateJson>(SHIFT_TEMPLATE_ENDPOINTS.BY_ID(id));
    return ShiftTemplateModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(SHIFT_TEMPLATE_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(SHIFT_TEMPLATE_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(SHIFT_TEMPLATE_ENDPOINTS.DELETE(id));
  }
}
