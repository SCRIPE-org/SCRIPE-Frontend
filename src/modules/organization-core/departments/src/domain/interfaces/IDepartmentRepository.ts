import type { Department } from "../entities/Department";
import type {
  CreateDepartmentPayload,
  DepartmentListParams,
  UpdateDepartmentPayload,
} from "./IDepartmentService";

export interface DepartmentPagedResult {
  items: Department[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface DepartmentBranchOption {
  id: string;
  name: string;
  nameEn: string;
  nameAr: string | null;
  code: string | null;
  isActive: boolean;
}

export interface IDepartmentRepository {
  getAll(params: DepartmentListParams): Promise<DepartmentPagedResult>;
  getById(id: string): Promise<Department>;
  create(payload: CreateDepartmentPayload): Promise<string>;
  update(id: string, payload: UpdateDepartmentPayload): Promise<void>;
  setStatus(id: string, isActive: boolean): Promise<void>;
  delete(id: string): Promise<void>;
  getBranches(): Promise<DepartmentBranchOption[]>;
}
