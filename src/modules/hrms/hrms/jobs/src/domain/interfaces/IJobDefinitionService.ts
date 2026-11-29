import type { JobDefinitionModel } from "../../data/models/JobDefinitionModel";

export interface JobDefinitionListResult {
  items: JobDefinitionModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface IJobDefinitionService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    isActive?: boolean;
  }): Promise<JobDefinitionListResult>;
  getById(id: string): Promise<JobDefinitionModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
}
