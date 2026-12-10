import type {
  CreateTeamPayload,
  Team,
  TeamAdminOption,
  TeamDetail,
  TeamListParams,
  TeamMember,
  UpdateTeamPayload,
  UpsertTeamMemberPayload,
} from "../entities/Team";

export interface TeamPagedResult {
  items: Team[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ITeamRepository {
  getAll(params: TeamListParams): Promise<TeamPagedResult>;
  getById(id: string): Promise<TeamDetail>;
  create(payload: CreateTeamPayload): Promise<string>;
  update(id: string, payload: UpdateTeamPayload): Promise<void>;
  delete(id: string): Promise<void>;
  getMembers(teamId: string): Promise<TeamMember[]>;
  upsertMember(teamId: string, payload: UpsertTeamMemberPayload): Promise<string>;
  revokeMember(teamId: string, adminId: string): Promise<void>;
  getTenantAdminOptions(tenantId?: string | null): Promise<TeamAdminOption[]>;
}
