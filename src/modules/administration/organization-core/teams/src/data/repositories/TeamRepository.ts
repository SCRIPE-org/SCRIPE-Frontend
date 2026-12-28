import type {
  CreateTeamPayload,
  TeamUserOption,
  TeamDetail,
  TeamListParams,
  TeamMember,
  UpdateTeamPayload,
  UpsertTeamMemberPayload,
} from "../../domain/entities/Team";
import type { ITeamRepository, TeamPagedResult } from "../../domain/interfaces/ITeamRepository";
import type { ITeamService } from "../../domain/interfaces/ITeamService";
import { TeamMapper } from "../mappers/TeamMapper";

/**
 * Team Repository converting HTTP DTOs to immutable domain entities.
 */
export class TeamRepository implements ITeamRepository {
  constructor(private readonly service: ITeamService) {}

  async getAll(params: TeamListParams): Promise<TeamPagedResult> {
    const response = await this.service.getAll(params);
    const items = (response.items ?? []).map(TeamMapper.toListEntity);
    const pageSize = response.pageSize || params.pageSize || 20;
    const page = response.pageNumber ?? response.page ?? params.page ?? 1;
    const totalCount = response.totalCount ?? items.length;
    const totalPages = response.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages,
      hasNextPage: response.hasNextPage ?? page < totalPages,
      hasPreviousPage: response.hasPreviousPage ?? page > 1,
    };
  }

  async getById(id: string): Promise<TeamDetail> {
    const dto = await this.service.getById(id);
    return TeamMapper.toDetailEntity(dto);
  }

  async create(payload: CreateTeamPayload): Promise<string> {
    const res = await this.service.create(payload);
    return res.id;
  }

  async update(id: string, payload: UpdateTeamPayload): Promise<void> {
    await this.service.update(id, payload);
  }

  async delete(id: string): Promise<void> {
    await this.service.delete(id);
  }

  async getMembers(teamId: string): Promise<TeamMember[]> {
    const dtos = await this.service.getMembers(teamId);
    return (dtos ?? []).map(TeamMapper.toMemberEntity);
  }

  async upsertMember(teamId: string, payload: UpsertTeamMemberPayload): Promise<string> {
    const res = await this.service.upsertMember(teamId, payload);
    return res.id;
  }

  async revokeMember(teamId: string, userId: string): Promise<void> {
    await this.service.revokeMember(teamId, userId);
  }

  async getTenantUserOptions(tenantId?: string | null): Promise<TeamUserOption[]> {
    const res = await this.service.getTenantUsers(tenantId);
    return (res.items ?? []).map((user) => {
      const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
      const display = fullName || user.username || user.email || "User";
      const suffix = user.email ? ` (${user.email})` : "";
      return {
        id: user.id,
        label: `${display}${suffix}`,
        email: user.email ?? undefined,
        username: user.username ?? display,
      };
    });
  }
}
