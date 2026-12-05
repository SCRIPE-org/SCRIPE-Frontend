import type {
  AttendanceRecordDto,
  StaffScheduleAssignmentDto,
  StaffShiftAssignmentDto,
  CsvPreviewDto,
  CsvImportResultDto,
} from "../../data/models/attendance.models";
import type {
  SubmitAttendanceCorrectionRequest,
  AttendanceCorrectionHistory,
  ApproveOvertimeRequest,
  ConfirmAbsenceRequest,
  PeriodSummaryParams,
  PeriodAttendanceReport,
} from "../entities/AttendanceRecord";
import type {
  AttendanceFilterParams,
  CreateManualPunchDto,
  UpdateAttendancePunchDto,
  CreateScheduleAssignmentDto,
  UpdateScheduleAssignmentDto,
  BulkAssignScheduleDto,
  CreateShiftAssignmentDto,
  BulkAssignShiftDto,
} from "./IAttendanceRepository";

export interface IAttendanceService {
  getRecords(params: AttendanceFilterParams): Promise<AttendanceRecordDto[]>;
  getRecordById(id: string): Promise<AttendanceRecordDto>;
  createManualPunch(dto: CreateManualPunchDto): Promise<{ id: string }>;
  updatePunch(id: string, dto: UpdateAttendancePunchDto): Promise<void>;
  previewCsv(csvContent: string, timezone?: string): Promise<CsvPreviewDto>;
  importCsv(
    csvContent: string,
    timezone?: string,
    overwriteExistingNonCorrected?: boolean,
  ): Promise<CsvImportResultDto>;
  getScheduleAssignments(staffMemberId: string): Promise<StaffScheduleAssignmentDto[]>;
  createScheduleAssignment(dto: CreateScheduleAssignmentDto): Promise<{ id: string }>;
  updateScheduleAssignment(id: string, dto: UpdateScheduleAssignmentDto): Promise<void>;
  deleteScheduleAssignment(id: string): Promise<void>;
  bulkAssignSchedule(dto: BulkAssignScheduleDto): Promise<{ assignedCount: number }>;
  getShiftAssignments(
    staffMemberId: string,
    startDate: string,
    endDate: string,
  ): Promise<StaffShiftAssignmentDto[]>;
  createShiftAssignment(dto: CreateShiftAssignmentDto): Promise<{ id: string }>;
  deleteShiftAssignment(id: string): Promise<void>;
  bulkAssignShift(dto: BulkAssignShiftDto): Promise<{ assignedCount: number }>;
  submitCorrection(id: string, request: SubmitAttendanceCorrectionRequest): Promise<void>;
  getCorrections(id: string): Promise<AttendanceCorrectionHistory[]>;
  approveOvertime(id: string, request: ApproveOvertimeRequest): Promise<void>;
  confirmAbsence(request: ConfirmAbsenceRequest): Promise<{ id: string }>;
  getPeriodSummary(params: PeriodSummaryParams): Promise<PeriodAttendanceReport>;
}
