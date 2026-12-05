import type { IApiService } from "@/core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { ATTENDANCE_ENDPOINTS } from "./attendance.endpoints";
import type {
  AttendanceRecordDto,
  StaffScheduleAssignmentDto,
  StaffShiftAssignmentDto,
  CsvPreviewDto,
  CsvImportResultDto,
} from "../models/attendance.models";
import type {
  AttendanceFilterParams,
  CreateManualPunchDto,
  UpdateAttendancePunchDto,
  CreateScheduleAssignmentDto,
  UpdateScheduleAssignmentDto,
  BulkAssignScheduleDto,
  CreateShiftAssignmentDto,
  BulkAssignShiftDto,
} from "../../domain/interfaces/IAttendanceRepository";
import type { IAttendanceService } from "../../domain/interfaces/IAttendanceService";

export class AttendanceService implements IAttendanceService {
  constructor(private readonly api: IApiService) {}

  async getRecords(params: AttendanceFilterParams): Promise<AttendanceRecordDto[]> {
    const queryParams: Record<string, string> = {
      startDate: params.startDate,
      endDate: params.endDate,
    };
    if (params.branchId) queryParams.branchId = params.branchId;
    if (params.staffMemberId) queryParams.staffMemberId = params.staffMemberId;

    const url = buildUrl(ATTENDANCE_ENDPOINTS.RECORDS, queryParams);
    return this.api.get<AttendanceRecordDto[]>(url);
  }

  async getRecordById(id: string): Promise<AttendanceRecordDto> {
    return this.api.get<AttendanceRecordDto>(ATTENDANCE_ENDPOINTS.RECORD_BY_ID(id));
  }

  async createManualPunch(dto: CreateManualPunchDto): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(ATTENDANCE_ENDPOINTS.RECORD_CREATE, dto);
  }

  async updatePunch(id: string, dto: UpdateAttendancePunchDto): Promise<void> {
    await this.api.put(ATTENDANCE_ENDPOINTS.RECORD_UPDATE(id), dto);
  }

  async previewCsv(csvContent: string, timezone: string = "UTC"): Promise<CsvPreviewDto> {
    return this.api.post<CsvPreviewDto>(ATTENDANCE_ENDPOINTS.CSV_PREVIEW, {
      csvContent,
      defaultTimezone: timezone,
    });
  }

  async importCsv(
    csvContent: string,
    timezone: string = "UTC",
    overwriteExistingNonCorrected: boolean = false,
  ): Promise<CsvImportResultDto> {
    return this.api.post<CsvImportResultDto>(ATTENDANCE_ENDPOINTS.CSV_IMPORT, {
      csvContent,
      defaultTimezone: timezone,
      overwriteExistingNonCorrected,
    });
  }

  // Schedule Assignments
  async getScheduleAssignments(staffMemberId: string): Promise<StaffScheduleAssignmentDto[]> {
    return this.api.get<StaffScheduleAssignmentDto[]>(
      ATTENDANCE_ENDPOINTS.SCHEDULE_ASSIGNMENTS_BY_STAFF(staffMemberId),
    );
  }

  async createScheduleAssignment(dto: CreateScheduleAssignmentDto): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(ATTENDANCE_ENDPOINTS.SCHEDULE_ASSIGNMENTS, dto);
  }

  async updateScheduleAssignment(id: string, dto: UpdateScheduleAssignmentDto): Promise<void> {
    await this.api.put(ATTENDANCE_ENDPOINTS.SCHEDULE_ASSIGNMENT_BY_ID(id), dto);
  }

  async deleteScheduleAssignment(id: string): Promise<void> {
    await this.api.delete(ATTENDANCE_ENDPOINTS.SCHEDULE_ASSIGNMENT_BY_ID(id));
  }

  async bulkAssignSchedule(dto: BulkAssignScheduleDto): Promise<{ assignedCount: number }> {
    return this.api.post<{ assignedCount: number }>(
      ATTENDANCE_ENDPOINTS.SCHEDULE_ASSIGNMENTS_BULK,
      dto,
    );
  }

  // Shift Assignments
  async getShiftAssignments(
    staffMemberId: string,
    startDate: string,
    endDate: string,
  ): Promise<StaffShiftAssignmentDto[]> {
    const url = buildUrl(ATTENDANCE_ENDPOINTS.SHIFT_ASSIGNMENTS_BY_STAFF(staffMemberId), {
      startDate,
      endDate,
    });
    return this.api.get<StaffShiftAssignmentDto[]>(url);
  }

  async createShiftAssignment(dto: CreateShiftAssignmentDto): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(ATTENDANCE_ENDPOINTS.SHIFT_ASSIGNMENTS, dto);
  }

  async deleteShiftAssignment(id: string): Promise<void> {
    await this.api.delete(ATTENDANCE_ENDPOINTS.SHIFT_ASSIGNMENT_BY_ID(id));
  }

  async bulkAssignShift(dto: BulkAssignShiftDto): Promise<{ assignedCount: number }> {
    return this.api.post<{ assignedCount: number }>(
      ATTENDANCE_ENDPOINTS.SHIFT_ASSIGNMENTS_BULK,
      dto,
    );
  }

  // ── Sprint 3: Audited Corrections, Overtime & Reports ──

  async submitCorrection(
    id: string,
    request: import("../../domain/entities/AttendanceRecord").SubmitAttendanceCorrectionRequest,
  ): Promise<void> {
    await this.api.post(ATTENDANCE_ENDPOINTS.CORRECTIONS(id), request);
  }

  async getCorrections(
    id: string,
  ): Promise<import("../../domain/entities/AttendanceRecord").AttendanceCorrectionHistory[]> {
    return this.api.get<
      import("../../domain/entities/AttendanceRecord").AttendanceCorrectionHistory[]
    >(ATTENDANCE_ENDPOINTS.CORRECTIONS(id));
  }

  async approveOvertime(
    id: string,
    request: import("../../domain/entities/AttendanceRecord").ApproveOvertimeRequest,
  ): Promise<void> {
    await this.api.post(ATTENDANCE_ENDPOINTS.OVERTIME_APPROVE(id), request);
  }

  async confirmAbsence(
    request: import("../../domain/entities/AttendanceRecord").ConfirmAbsenceRequest,
  ): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(ATTENDANCE_ENDPOINTS.CONFIRM_ABSENCE, request);
  }

  async getPeriodSummary(
    params: import("../../domain/entities/AttendanceRecord").PeriodSummaryParams,
  ): Promise<import("../../domain/entities/AttendanceRecord").PeriodAttendanceReport> {
    const queryParams: Record<string, string> = {
      startDate: params.startDate,
      endDate: params.endDate,
    };
    if (params.branchId) queryParams.branchId = params.branchId;
    if (params.staffMemberId) queryParams.staffMemberId = params.staffMemberId;

    const url = buildUrl(ATTENDANCE_ENDPOINTS.PERIOD_SUMMARY, queryParams);
    return this.api.get<import("../../domain/entities/AttendanceRecord").PeriodAttendanceReport>(
      url,
    );
  }
}
