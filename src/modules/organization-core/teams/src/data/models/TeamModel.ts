export interface TeamListDto {
  id: string;
  name: string;
}

export interface TeamDetailDto {
  id: string;
  name: string;
  departmentId: string;
  createdAt: string;
  modifiedAt?: string | null;
}

export interface TeamMemberDto {
  id: string;
  teamId: string;
  adminId: string;
  staffMemberId?: string | null;
  isLead: boolean;
  validFromUtc: string;
  validToUtc?: string | null;
  isActive: boolean;
}

export interface TeamListResponseDto {
  items: TeamListDto[];
  totalCount: number;
  page?: number;
  pageNumber?: number;
  pageSize: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}
