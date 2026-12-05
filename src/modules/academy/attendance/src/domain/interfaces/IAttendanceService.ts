import type {
  SessionListFilters,
  TrainingSessionDto,
  TrainingSessionPageDto,
} from "@modules/academy/shared";
import type {
  AttendanceCorrection,
  AttendanceHistoryEntry,
  AttendanceRecord,
  AttendanceRegister,
  BulkAttendanceIntent,
} from "../entities/Attendance";

export type AttendanceRegisterDto = Omit<AttendanceRegister, "session"> & {
  session: TrainingSessionDto;
};

/**
 * Service contract for Academy attendance queue, register recording, corrections, and history.
 */
export interface IAttendanceService {
  list(filters: SessionListFilters, signal?: AbortSignal): Promise<TrainingSessionPageDto>;
  get(sessionId: string, signal?: AbortSignal): Promise<AttendanceRegisterDto>;
  record(sessionId: string, intent: BulkAttendanceIntent): Promise<{ records: AttendanceRecord[] }>;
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
