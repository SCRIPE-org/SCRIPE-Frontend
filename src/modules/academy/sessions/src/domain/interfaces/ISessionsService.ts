import type {
  SessionAction,
  SessionGroupContext,
  SessionListFilters,
  SessionSchedule,
  TrainingSessionData,
} from "../entities/TrainingSession";

export interface SessionPageData {
  items: TrainingSessionData[];
  totalCount: number;
  page: number;
  pageSize: number;
}

/**
 * Service contract for Academy training session API calls.
 */
export interface ISessionsService {
  list(filters: SessionListFilters, signal?: AbortSignal): Promise<SessionPageData>;
  get(id: string, signal?: AbortSignal): Promise<TrainingSessionData>;
  groupContext(groupId: string, signal?: AbortSignal): Promise<SessionGroupContext>;
  create(schedule: SessionSchedule, idempotencyKey?: string): Promise<TrainingSessionData>;
  reschedule(
    id: string,
    expectedVersion: string,
    schedule: SessionSchedule,
    idempotencyKey?: string,
  ): Promise<TrainingSessionData>;
  transition(
    id: string,
    action: SessionAction,
    expectedVersion: string,
    reason?: string,
    idempotencyKey?: string,
  ): Promise<TrainingSessionData>;
}
