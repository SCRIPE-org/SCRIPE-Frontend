import type { ITrainingGroupsRepository } from "../../domain/interfaces/ITrainingGroupsRepository";
import type { ITrainingGroupsService } from "../../domain/interfaces/ITrainingGroupsService";
import type {
  TrainingGroup,
  GroupMembership,
  GroupCoach,
  AvailableCoach,
  GroupRosterItem,
  CreateTrainingGroupPayload,
  UpdateTrainingGroupPayload,
  AssignAthletePayload,
  TransferAthletePayload,
  AssignCoachPayload,
} from "../../domain/entities/TrainingGroup";

/**
 * Repository for Academy training groups and squad memberships.
 */
export class TrainingGroupsRepository implements ITrainingGroupsRepository {
  constructor(private readonly service: ITrainingGroupsService) {}

  async getGroups(
    offeringId?: string,
    branchId?: string,
    status?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<TrainingGroup[]> {
    return await this.service.getGroups(offeringId, branchId, status, sortBy, sortDirection);
  }

  async getGroupById(id: string): Promise<TrainingGroup> {
    return await this.service.getGroupById(id);
  }

  async createGroup(
    payload: CreateTrainingGroupPayload,
    idempotencyKey?: string,
  ): Promise<TrainingGroup> {
    return await this.service.createGroup(payload, idempotencyKey);
  }

  async updateGroup(
    id: string,
    payload: UpdateTrainingGroupPayload,
    idempotencyKey?: string,
  ): Promise<TrainingGroup> {
    return await this.service.updateGroup(id, payload, idempotencyKey);
  }

  async archiveGroup(id: string): Promise<void> {
    return await this.service.archiveGroup(id);
  }

  async getRoster(groupId: string, activeOnly = true): Promise<GroupRosterItem[]> {
    return await this.service.getRoster(groupId, activeOnly);
  }

  async getAvailableCoaches(sportId?: string, branchId?: string): Promise<AvailableCoach[]> {
    return await this.service.getAvailableCoaches(sportId, branchId);
  }

  async assignAthlete(
    groupId: string,
    payload: AssignAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership> {
    return await this.service.assignAthlete(groupId, payload, idempotencyKey);
  }

  async removeAthlete(
    groupId: string,
    membershipId: string,
    reason?: string,
    idempotencyKey?: string,
  ): Promise<void> {
    return await this.service.removeAthlete(groupId, membershipId, reason, idempotencyKey);
  }

  async transferAthlete(
    groupId: string,
    membershipId: string,
    payload: TransferAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership> {
    return await this.service.transferAthlete(groupId, membershipId, payload, idempotencyKey);
  }

  async assignCoach(
    groupId: string,
    payload: AssignCoachPayload,
    idempotencyKey?: string,
  ): Promise<GroupCoach> {
    return await this.service.assignCoach(groupId, payload, idempotencyKey);
  }

  async removeCoach(groupId: string, coachId: string): Promise<void> {
    return await this.service.removeCoach(groupId, coachId);
  }
}
