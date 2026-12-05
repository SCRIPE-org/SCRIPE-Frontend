import { TrainingSession, type SessionListFilters } from "@modules/academy/shared";
import {
  AttendanceRequestError,
  type AttendanceCorrection,
  type BulkAttendanceIntent,
} from "../../domain/entities/Attendance";
import type { IAttendanceRepository } from "../../domain/interfaces/IAttendanceRepository";
import type { IAttendanceService } from "../../domain/interfaces/IAttendanceService";

const failures = {
  403: "forbidden",
  404: "notFound",
  409: "conflict",
  400: "invalid",
  422: "invalid",
} as const;

/**
 * Repository for Academy session attendance queue, register, and corrections.
 */
export class AttendanceRepository implements IAttendanceRepository {
  constructor(private readonly service: IAttendanceService) {}

  async list(filters: SessionListFilters, signal?: AbortSignal) {
    const page = await this.request(this.service.list(filters, signal));
    return { ...page, items: page.items.map((session) => new TrainingSession(session)) };
  }

  async get(sessionId: string, signal?: AbortSignal) {
    if (!sessionId || !sessionId.trim()) {
      throw new AttendanceRequestError("notFound");
    }
    const register = await this.request(this.service.get(sessionId, signal));
    return { ...register, session: new TrainingSession(register.session) };
  }

  async record(sessionId: string, intent: BulkAttendanceIntent) {
    return (await this.request(this.service.record(sessionId, intent))).records;
  }

  correct(
    sessionId: string,
    athleteId: string,
    correction: AttendanceCorrection,
    idempotencyKey?: string,
  ) {
    return this.request(this.service.correct(sessionId, athleteId, correction, idempotencyKey));
  }

  history(sessionId: string, athleteId: string, signal?: AbortSignal) {
    return this.request(this.service.history(sessionId, athleteId, signal));
  }

  private async request<T>(request: Promise<T>): Promise<T> {
    try {
      return await request;
    } catch (error) {
      const failure = error as {
        code?: string;
        status?: number;
        response?: { status?: number };
      } | null;
      if (failure?.code === "ERR_CANCELED") throw error;
      const status = failure?.response?.status ?? failure?.status;
      throw new AttendanceRequestError(failures[status as keyof typeof failures] ?? "unavailable");
    }
  }
}
