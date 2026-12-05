import { buildUrl } from "@core/config/api-endpoints/_shared";
import type { IApiService } from "@core/interfaces/api.interface";
import type {
  SessionAction,
  SessionGroupContext,
  SessionListFilters,
  SessionSchedule,
} from "../../domain/entities/TrainingSession";
import type { ISessionsService } from "../../domain/interfaces/ISessionsService";
import type { TrainingSessionDto, TrainingSessionPageDto } from "../models/TrainingSessionDto";
import { SESSIONS_ENDPOINTS } from "./sessions.endpoints";

function nextIdempotencyKey(explicit?: string): string {
  return explicit?.trim() || crypto.randomUUID();
}

/**
 * HTTP service for Academy training sessions with header-based Idempotency-Key support.
 */
export class SessionsService implements ISessionsService {
  constructor(private readonly api: IApiService) {}

  list(filters: SessionListFilters, signal?: AbortSignal) {
    return this.api.get<TrainingSessionPageDto>(
      buildUrl(SESSIONS_ENDPOINTS.LIST, { ...filters }),
      undefined,
      signal,
    );
  }

  get(id: string, signal?: AbortSignal) {
    return this.api.get<TrainingSessionDto>(SESSIONS_ENDPOINTS.BY_ID(id), undefined, signal);
  }

  groupContext(groupId: string, signal?: AbortSignal) {
    return this.api.get<SessionGroupContext>(
      SESSIONS_ENDPOINTS.GROUP_CONTEXT(groupId),
      undefined,
      signal,
    );
  }

  create(schedule: SessionSchedule, idempotencyKey?: string) {
    return this.api.post<TrainingSessionDto>(SESSIONS_ENDPOINTS.LIST, schedule, undefined, {
      idempotencyKey: nextIdempotencyKey(idempotencyKey),
    });
  }

  reschedule(
    id: string,
    expectedVersion: string,
    schedule: SessionSchedule,
    idempotencyKey?: string,
  ) {
    return this.api.put<TrainingSessionDto>(
      SESSIONS_ENDPOINTS.BY_ID(id),
      { ...schedule, expectedVersion },
      undefined,
      { idempotencyKey: nextIdempotencyKey(idempotencyKey) },
    );
  }

  transition(
    id: string,
    action: SessionAction,
    expectedVersion: string,
    reason?: string,
    idempotencyKey?: string,
  ) {
    const payload = action === "cancel" ? { expectedVersion, reason } : { expectedVersion };
    return this.api.post<TrainingSessionDto>(
      SESSIONS_ENDPOINTS.TRANSITION(id, action),
      payload,
      undefined,
      {
        idempotencyKey: nextIdempotencyKey(idempotencyKey),
      },
    );
  }
}
