import type { JobGrade } from "../entities/JobGrade";

export interface JobGradeListParams {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
}

export interface IJobGradeRepository {
  getAll(params: JobGradeListParams): Promise<{
    items: JobGrade[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<JobGrade>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
