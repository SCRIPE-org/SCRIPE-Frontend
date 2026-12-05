import { buildUrl, V1 } from "@core/config/api-endpoints/_shared";
import type { IApiService } from "@core/interfaces/api.interface";
import type { SessionListFilters, TrainingSessionPageDto } from "@modules/academy/shared";
import type {
  AttendanceCorrection,
  AttendanceHistoryEntry,
  AttendanceRecord,
  BulkAttendanceIntent,
} from "../../domain/entities/Attendance";
import type {
  AttendanceRegisterDto,
  IAttendanceService,
} from "../../domain/interfaces/IAttendanceService";

const base = V1 + "/academy/attendance";
const sessionPath = (id: string) => base + "/" + encodeURIComponent(id);
const athletePath = (sessionId: string, athleteId: string) =>
  sessionPath(sessionId) + "/athletes/" + encodeURIComponent(athleteId);

/**
 * HTTP service for Academy session attendance using header-based Idempotency-Key (`BE-035`).
 */
export class AttendanceService implements IAttendanceService {
  constructor(private readonly api: IApiService) {}

  list(filters: SessionListFilters, signal?: AbortSignal) {
    return this.api.get<TrainingSessionPageDto>(buildUrl(base, { ...filters }), undefined, signal);
  }

  get(sessionId: string, signal?: AbortSignal) {
    return this.api.get<AttendanceRegisterDto>(sessionPath(sessionId), undefined, signal);
  }

  record(sessionId: string, intent: BulkAttendanceIntent) {
    const { idempotencyKey, ...body } = intent;
    return this.api.post<{ records: AttendanceRecord[] }>(
      sessionPath(sessionId) + "/bulk",
      body,
      undefined,
      { idempotencyKey },
    );
  }

  correct(
    sessionId: string,
    athleteId: string,
    correction: AttendanceCorrection,
    idempotencyKey?: string,
  ) {
    return this.api.put<AttendanceRecord>(
      athletePath(sessionId, athleteId),
      correction,
      undefined,
      { idempotencyKey: idempotencyKey?.trim() || crypto.randomUUID() },
    );
  }

  history(sessionId: string, athleteId: string, signal?: AbortSignal) {
    return this.api.get<AttendanceHistoryEntry[]>(
      athletePath(sessionId, athleteId) + "/history",
      undefined,
      signal,
    );
  }
}
