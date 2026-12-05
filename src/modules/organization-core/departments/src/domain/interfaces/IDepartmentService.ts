import type {
  BranchOptionDto,
  DepartmentDto,
  DepartmentListResponseDto,
} from "../../data/models/DepartmentModel";

export interface DepartmentListParams {
  page: number;
  pageSize: number;
  search?: string;
  branchId?: string;
  isActive?: boolean;
}

export interface CreateDepartmentPayload {
  code: string;
  nameEn: string;
  nameAr: string;
  name: string;
  branchId: string;
  parentDepartmentId?: string | null;
  description?: string | null;
  isActive: boolean;
}

export interface UpdateDepartmentPayload {
  code: string;
  nameEn: string;
  nameAr: string;
  name: string;
  branchId: string;
  parentDepartmentId?: string | null;
  description?: string | null;
  isActive: boolean;
}

export interface IDepartmentService {
  getAll(params: DepartmentListParams): Promise<DepartmentListResponseDto>;
  getById(id: string): Promise<DepartmentDto>;
  create(payload: CreateDepartmentPayload): Promise<{ id: string }>;
  update(id: string, payload: UpdateDepartmentPayload): Promise<void>;
  setStatus(id: string, isActive: boolean): Promise<void>;
  delete(id: string): Promise<void>;
  getBranches(): Promise<BranchOptionDto[]>;
}
