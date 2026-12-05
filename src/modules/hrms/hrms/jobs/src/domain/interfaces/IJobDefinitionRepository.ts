import type { JobDefinition } from "../entities/JobDefinition";

export interface JobDefinitionListParams {
  page: number;
  pageSize: number;
  search?: string;
  isActive?: boolean;
}

export interface IJobDefinitionRepository {
  getAll(params: JobDefinitionListParams): Promise<{
    items: JobDefinition[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<JobDefinition>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
