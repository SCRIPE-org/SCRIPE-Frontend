import type { WorkSchedule } from "../entities/WorkSchedule";
import type { WorkScheduleListParams } from "./IWorkScheduleService";

export interface PagedWorkScheduleResult {
  items: WorkSchedule[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IWorkScheduleRepository {
  getAll(params: WorkScheduleListParams): Promise<PagedWorkScheduleResult>;
  getById(id: string): Promise<WorkSchedule>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
