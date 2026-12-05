import type { SessionListFilters, SessionPage } from "@modules/academy/shared";
import type {
  AttendanceCorrection,
  AttendanceHistoryEntry,
  AttendanceRecord,
  AttendanceRegister,
  BulkAttendanceIntent,
} from "../entities/Attendance";

/**
 * Repository contract for Academy attendance operations.
 */
export interface IAttendanceRepository {
  list(filters: SessionListFilters, signal?: AbortSignal): Promise<SessionPage>;
  get(sessionId: string, signal?: AbortSignal): Promise<AttendanceRegister>;
  record(sessionId: string, intent: BulkAttendanceIntent): Promise<AttendanceRecord[]>;
  correct(
    sessionId: string,
    athleteId: string,
    correction: AttendanceCorrection,
    idempotencyKey?: string,
  ): Promise<AttendanceRecord>;
  history(
    sessionId: string,
    athleteId: string,
    signal?: AbortSignal,
  ): Promise<AttendanceHistoryEntry[]>;
}
