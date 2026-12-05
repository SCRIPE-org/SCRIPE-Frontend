import type { IApiService } from "@core/interfaces/api.interface";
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
import { TRAINING_GROUPS_ENDPOINTS } from "./training-groups.endpoints";

function nextIdempotencyKey(explicit?: string): string {
  return explicit?.trim() || crypto.randomUUID();
}

/**
 * HTTP service for Academy training groups with header-based Idempotency-Key propagation.
 */
export class TrainingGroupsService implements ITrainingGroupsService {
  constructor(private readonly api: IApiService) {}

  async getGroups(
    offeringId?: string,
    branchId?: string,
    status?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<TrainingGroup[]> {
    const url = TRAINING_GROUPS_ENDPOINTS.LIST(offeringId, branchId, status, sortBy, sortDirection);
    return await this.api.get<TrainingGroup[]>(url);
  }

  async getGroupById(id: string): Promise<TrainingGroup> {
    const url = TRAINING_GROUPS_ENDPOINTS.GET_BY_ID(id);
    return await this.api.get<TrainingGroup>(url);
  }

  async createGroup(
    payload: CreateTrainingGroupPayload,
    idempotencyKey?: string,
  ): Promise<TrainingGroup> {
    const url = TRAINING_GROUPS_ENDPOINTS.CREATE();
    return await this.api.post<TrainingGroup>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async updateGroup(
    id: string,
    payload: UpdateTrainingGroupPayload,
    idempotencyKey?: string,
  ): Promise<TrainingGroup> {
    const url = TRAINING_GROUPS_ENDPOINTS.UPDATE(id);
    return await this.api.put<TrainingGroup>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async archiveGroup(id: string): Promise<void> {
    const url = TRAINING_GROUPS_ENDPOINTS.ARCHIVE(id);
    await this.api.delete<void>(url);
  }

  async getRoster(groupId: string, activeOnly = true): Promise<GroupRosterItem[]> {
    const url = TRAINING_GROUPS_ENDPOINTS.ROSTER(groupId, activeOnly);
    return await this.api.get<GroupRosterItem[]>(url);
  }

  async getAvailableCoaches(sportId?: string, branchId?: string): Promise<AvailableCoach[]> {
    const url = TRAINING_GROUPS_ENDPOINTS.AVAILABLE_COACHES(sportId, branchId);
    return await this.api.get<AvailableCoach[]>(url);
  }

  async assignAthlete(
    groupId: string,
    payload: AssignAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership> {
    const url = TRAINING_GROUPS_ENDPOINTS.ASSIGN_ATHLETE(groupId);
    return await this.api.post<GroupMembership>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async removeAthlete(
    groupId: string,
    membershipId: string,
    reason?: string,
    idempotencyKey?: string,
  ): Promise<void> {
    const url = TRAINING_GROUPS_ENDPOINTS.REMOVE_ATHLETE(groupId, membershipId, reason);
    await this.api.delete<void>(url, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async transferAthlete(
    groupId: string,
    membershipId: string,
    payload: TransferAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership> {
    const url = TRAINING_GROUPS_ENDPOINTS.TRANSFER_ATHLETE(groupId, membershipId);
    return await this.api.post<GroupMembership>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async assignCoach(
    groupId: string,
    payload: AssignCoachPayload,
    idempotencyKey?: string,
  ): Promise<GroupCoach> {
    const url = TRAINING_GROUPS_ENDPOINTS.ASSIGN_COACH(groupId);
    return await this.api.post<GroupCoach>(url, payload, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  async removeCoach(groupId: string, coachId: string): Promise<void> {
    const url = TRAINING_GROUPS_ENDPOINTS.REMOVE_COACH(groupId, coachId);
    await this.api.delete<void>(url);
  }
}
