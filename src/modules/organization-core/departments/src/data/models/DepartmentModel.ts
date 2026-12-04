/**
 * Department DTOs & API Response Contracts
 */
export interface DepartmentDto {
  id: string;
  code?: string | null;
  name?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  branchId?: string | null;
  branchName?: string | null;
  parentDepartmentId?: string | null;
  parentDepartmentName?: string | null;
  description?: string | null;
  isActive?: boolean | null;
  createdAt?: string | null;
  modifiedAt?: string | null;
}

export interface DepartmentListResponseDto {
  items: DepartmentDto[];
  totalCount: number;
  pageNumber?: number;
  page?: number;
  pageSize: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface BranchOptionDto {
  id: string;
  name?: string | null;
  nameEn?: string | null;
  nameAr?: string | null;
  code?: string | null;
  isActive?: boolean | null;
}

export interface BranchListResponseDto {
  items: BranchOptionDto[];
  totalCount?: number;
}
