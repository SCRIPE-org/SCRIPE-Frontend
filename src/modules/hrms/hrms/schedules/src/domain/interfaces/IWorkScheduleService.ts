import type { WorkScheduleModel } from "../../data/models/WorkScheduleModel";

export interface WorkScheduleListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  isActive?: boolean;
}

export interface WorkScheduleListResult {
  items: WorkScheduleModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IWorkScheduleService {
  getAll(params: WorkScheduleListParams): Promise<WorkScheduleListResult>;
  getById(id: string): Promise<WorkScheduleModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
