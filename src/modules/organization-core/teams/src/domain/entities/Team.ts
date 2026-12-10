export interface Team {
  id: string;
  name: string;
}

export interface TeamDetail {
  id: string;
  name: string;
  departmentId: string;
  createdAt: string;
  modifiedAt: string | null;
}

export interface TeamMember {
  id: string;
  teamId: string;
  adminId: string;
  staffMemberId: string | null;
  isLead: boolean;
  validFromUtc: string;
  validToUtc: string | null;
  isActive: boolean;
}

export interface TeamListParams {
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

export interface CreateTeamPayload {
  name: string;
  departmentId: string;
}

export interface UpdateTeamPayload {
  name: string;
  departmentId: string;
}

export interface UpsertTeamMemberPayload {
  adminId: string;
  staffMemberId?: string | null;
  isLead: boolean;
  validFromUtc?: string | null;
  validToUtc?: string | null;
}

export interface TeamAdminOption {
  id: string;
  label: string;
  email?: string;
  username: string;
}
