import type {
  AttendanceCorrection,
  AttendanceEntry,
  AttendanceRecord,
  AttendanceRegister,
  AttendanceRow,
  BulkAttendanceIntent,
} from "../../domain/entities/Attendance";

/**
 * Wire DTO models for Academy session attendance register and correction payloads.
 */
export type AttendanceRecordDto = AttendanceRecord;
export type AttendanceRowDto = AttendanceRow;
export type AttendanceRegisterDto = AttendanceRegister;
export type AttendanceEntryDto = AttendanceEntry;
export type BulkAttendanceIntentDto = BulkAttendanceIntent;
export type AttendanceCorrectionDto = AttendanceCorrection;
