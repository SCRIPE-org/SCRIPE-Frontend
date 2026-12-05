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
} from "../entities/TrainingGroup";

/**
 * Service contract for Academy training groups, rosters, and coach assignments.
 */
export interface ITrainingGroupsService {
  getGroups(
    offeringId?: string,
    branchId?: string,
    status?: string,
    sortBy?: string,
    sortDirection?: "asc" | "desc",
  ): Promise<TrainingGroup[]>;
  getGroupById(id: string): Promise<TrainingGroup>;
  createGroup(payload: CreateTrainingGroupPayload, idempotencyKey?: string): Promise<TrainingGroup>;
  updateGroup(
    id: string,
    payload: UpdateTrainingGroupPayload,
    idempotencyKey?: string,
  ): Promise<TrainingGroup>;
  archiveGroup(id: string): Promise<void>;
  getRoster(groupId: string, activeOnly?: boolean): Promise<GroupRosterItem[]>;
  getAvailableCoaches(sportId?: string, branchId?: string): Promise<AvailableCoach[]>;
  assignAthlete(
    groupId: string,
    payload: AssignAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership>;
  removeAthlete(
    groupId: string,
    membershipId: string,
    reason?: string,
    idempotencyKey?: string,
  ): Promise<void>;
  transferAthlete(
    groupId: string,
    membershipId: string,
    payload: TransferAthletePayload,
    idempotencyKey?: string,
  ): Promise<GroupMembership>;
  assignCoach(
    groupId: string,
    payload: AssignCoachPayload,
    idempotencyKey?: string,
  ): Promise<GroupCoach>;
  removeCoach(groupId: string, coachId: string): Promise<void>;
}
