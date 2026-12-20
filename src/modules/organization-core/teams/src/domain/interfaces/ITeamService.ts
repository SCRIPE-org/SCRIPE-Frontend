import type {
  CreateTeamPayload,
  TeamListParams,
  UpdateTeamPayload,
  UpsertTeamMemberPayload,
} from "../entities/Team";
import type {
  TeamDetailDto,
  TeamListResponseDto,
  TeamMemberDto,
} from "../../data/models/TeamModel";

export interface TeamAdminOptionDto {
  id: string;
  username?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

export interface TeamAdminListDto {
  items: TeamAdminOptionDto[];
}

export interface ITeamService {
  getAll(params: TeamListParams): Promise<TeamListResponseDto>;
  getById(id: string): Promise<TeamDetailDto>;
  create(payload: CreateTeamPayload): Promise<{ id: string }>;
  update(id: string, payload: UpdateTeamPayload): Promise<void>;
  delete(id: string): Promise<void>;
  getMembers(teamId: string): Promise<TeamMemberDto[]>;
  upsertMember(teamId: string, payload: UpsertTeamMemberPayload): Promise<{ id: string }>;
  revokeMember(teamId: string, adminId: string): Promise<void>;
  getTenantAdmins(tenantId?: string | null): Promise<TeamAdminListDto>;
}
