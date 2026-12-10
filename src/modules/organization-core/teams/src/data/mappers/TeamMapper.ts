import type { Team, TeamDetail, TeamMember } from "../../domain/entities/Team";
import type { TeamDetailDto, TeamListDto, TeamMemberDto } from "../models/TeamModel";

/**
 * Pure mapper converting Team API DTOs into immutable domain entities.
 */
export const TeamMapper = {
  toListEntity(dto: TeamListDto): Team {
    return {
      id: dto.id,
      name: dto.name,
    };
  },

  toDetailEntity(dto: TeamDetailDto): TeamDetail {
    return {
      id: dto.id,
      name: dto.name,
      departmentId: dto.departmentId,
      createdAt: dto.createdAt,
      modifiedAt: dto.modifiedAt ?? null,
    };
  },

  toMemberEntity(dto: TeamMemberDto): TeamMember {
    return {
      id: dto.id,
      teamId: dto.teamId,
      adminId: dto.adminId,
      staffMemberId: dto.staffMemberId ?? null,
      isLead: dto.isLead,
      validFromUtc: dto.validFromUtc,
      validToUtc: dto.validToUtc ?? null,
      isActive: dto.isActive,
    };
  },
};
