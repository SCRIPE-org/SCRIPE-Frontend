import type { ShiftTemplateModel } from "../../data/models/ShiftTemplateModel";

export interface ShiftTemplateListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface ShiftTemplateListResult {
  items: ShiftTemplateModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IShiftTemplateService {
  getAll(params: ShiftTemplateListParams): Promise<ShiftTemplateListResult>;
  getById(id: string): Promise<ShiftTemplateModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
