import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  CreateTeamPayload,
  TeamListParams,
  UpdateTeamPayload,
  UpsertTeamMemberPayload,
} from "../../domain/entities/Team";
import type { ITeamService, TeamAdminListDto } from "../../domain/interfaces/ITeamService";
import type { TeamDetailDto, TeamListResponseDto, TeamMemberDto } from "../models/TeamModel";
import { TEAM_ENDPOINTS } from "./team.endpoints";

/**
 * HTTP Service for OrganizationCore Teams and Team Memberships.
 */
export class TeamService implements ITeamService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: TeamListParams): Promise<TeamListResponseDto> {
    const url = buildUrl(TEAM_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search?.trim() || undefined,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });
    return this.api.get<TeamListResponseDto>(url);
  }

  async getById(id: string): Promise<TeamDetailDto> {
    return this.api.get<TeamDetailDto>(TEAM_ENDPOINTS.BY_ID(id));
  }

  async create(payload: CreateTeamPayload): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(TEAM_ENDPOINTS.CREATE, payload);
  }

  async update(id: string, payload: UpdateTeamPayload): Promise<void> {
    await this.api.put(TEAM_ENDPOINTS.UPDATE(id), payload);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(TEAM_ENDPOINTS.DELETE(id));
  }

  async getMembers(teamId: string): Promise<TeamMemberDto[]> {
    return this.api.get<TeamMemberDto[]>(TEAM_ENDPOINTS.MEMBERS(teamId));
  }

  async upsertMember(teamId: string, payload: UpsertTeamMemberPayload): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(TEAM_ENDPOINTS.UPSERT_MEMBER(teamId), payload);
  }

  async revokeMember(teamId: string, adminId: string): Promise<void> {
    await this.api.delete(TEAM_ENDPOINTS.REVOKE_MEMBER(teamId, adminId));
  }

  async getTenantAdmins(tenantId?: string | null): Promise<TeamAdminListDto> {
    const base = tenantId
      ? TEAM_ENDPOINTS.TENANT_ADMINS(tenantId)
      : TEAM_ENDPOINTS.CURRENT_TENANT_ADMINS;
    const url = buildUrl(base, { page: 1, pageSize: 100 });
    return this.api.get<TeamAdminListDto>(url);
  }
}
