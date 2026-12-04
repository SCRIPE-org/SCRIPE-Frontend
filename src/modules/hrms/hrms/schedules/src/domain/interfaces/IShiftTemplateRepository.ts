import type { ShiftTemplate } from "../entities/ShiftTemplate";
import type { ShiftTemplateListParams } from "./IShiftTemplateService";

export interface PagedShiftTemplateResult {
  items: ShiftTemplate[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IShiftTemplateRepository {
  getAll(params: ShiftTemplateListParams): Promise<PagedShiftTemplateResult>;
  getById(id: string): Promise<ShiftTemplate>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
