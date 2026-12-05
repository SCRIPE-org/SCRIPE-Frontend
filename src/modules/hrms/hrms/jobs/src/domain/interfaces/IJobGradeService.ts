import type { JobGradeModel } from "../../data/models/JobGradeModel";

export interface JobGradeListResult {
  items: JobGradeModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IJobGradeService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
  }): Promise<JobGradeListResult>;
  getById(id: string): Promise<JobGradeModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
