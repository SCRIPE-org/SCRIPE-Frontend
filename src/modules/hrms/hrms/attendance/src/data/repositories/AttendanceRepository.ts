import type {
  IAttendanceRepository,
  AttendanceFilterParams,
  CreateManualPunchDto,
  UpdateAttendancePunchDto,
  CsvPreviewResult,
  CsvImportExecutionResult,
  CreateScheduleAssignmentDto,
  UpdateScheduleAssignmentDto,
  BulkAssignScheduleDto,
  CreateShiftAssignmentDto,
  BulkAssignShiftDto,
} from "../../domain/interfaces/IAttendanceRepository";
import type { AttendanceRecord } from "../../domain/entities/AttendanceRecord";
import type { StaffScheduleAssignment } from "../../domain/entities/StaffScheduleAssignment";
import type { StaffShiftAssignment } from "../../domain/entities/StaffShiftAssignment";
import type { AttendanceService } from "../services/AttendanceService";
import { AttendanceMapper } from "../mappers/AttendanceMapper";

export class AttendanceRepository implements IAttendanceRepository {
  constructor(private readonly service: AttendanceService) {}

  async getRecords(params: AttendanceFilterParams): Promise<AttendanceRecord[]> {
    const dtos = await this.service.getRecords(params);
    return dtos.map(AttendanceMapper.toRecordEntity);
  }

  async getRecordById(id: string): Promise<AttendanceRecord> {
    const dto = await this.service.getRecordById(id);
    return AttendanceMapper.toRecordEntity(dto);
  }

  async createManualPunch(dto: CreateManualPunchDto): Promise<{ id: string }> {
    return this.service.createManualPunch(dto);
  }

  async updatePunch(id: string, dto: UpdateAttendancePunchDto): Promise<void> {
    return this.service.updatePunch(id, dto);
  }

  async previewCsv(csvContent: string, timezone: string = "UTC"): Promise<CsvPreviewResult> {
    const res = await this.service.previewCsv(csvContent, timezone);
    return {
      totalRows: res.totalRows,
      validRows: res.validRows,
      invalidRows: res.invalidRows,
      duplicateRows: res.duplicateRows,
      conflictRows: res.conflictRows,
      rows: res.rows.map((r) => ({
        rowIndex: r.rowIndex,
        employeeCode: r.employeeCode,
        staffMemberName: r.staffMemberName,
        staffMemberId: r.staffMemberId,
        date: r.date,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        totalWorkedHours: r.totalWorkedHours,
        status: r.status,
        isValid: r.isValid,
        isDuplicate: r.isDuplicate,
        isConflict: r.isConflict,
        errorMessage: r.errorMessage,
      })),
    };
  }

  async importCsv(
    csvContent: string,
    timezone: string = "UTC",
    overwrite: boolean = false,
  ): Promise<CsvImportResultDto> {
    return this.service.importCsv(csvContent, timezone, overwrite);
  }

  async getScheduleAssignments(staffMemberId: string): Promise<StaffScheduleAssignment[]> {
    const dtos = await this.service.getScheduleAssignments(staffMemberId);
    return dtos.map(AttendanceMapper.toScheduleAssignmentEntity);
  }

  async createScheduleAssignment(dto: CreateScheduleAssignmentDto): Promise<{ id: string }> {
    return this.service.createScheduleAssignment(dto);
  }

  async updateScheduleAssignment(id: string, dto: UpdateScheduleAssignmentDto): Promise<void> {
    return this.service.updateScheduleAssignment(id, dto);
  }

  async deleteScheduleAssignment(id: string): Promise<void> {
    return this.service.deleteScheduleAssignment(id);
  }

  async bulkAssignSchedule(dto: BulkAssignScheduleDto): Promise<{ assignedCount: number }> {
    return this.service.bulkAssignSchedule(dto);
  }

  async getShiftAssignments(
    staffMemberId: string,
    startDate: string,
    endDate: string,
  ): Promise<StaffShiftAssignment[]> {
    const dtos = await this.service.getShiftAssignments(staffMemberId, startDate, endDate);
    return dtos.map(AttendanceMapper.toShiftAssignmentEntity);
  }

  async createShiftAssignment(dto: CreateShiftAssignmentDto): Promise<{ id: string }> {
    return this.service.createShiftAssignment(dto);
  }

  async deleteShiftAssignment(id: string): Promise<void> {
    return this.service.deleteShiftAssignment(id);
  }

  async bulkAssignShift(dto: BulkAssignShiftDto): Promise<{ assignedCount: number }> {
    return this.service.bulkAssignShift(dto);
  }

  // ── Sprint 3: Audited Corrections, Overtime & Reports ──

  async submitCorrection(
    id: string,
    request: import("../../domain/entities/AttendanceRecord").SubmitAttendanceCorrectionRequest,
  ): Promise<void> {
    return this.service.submitCorrection(id, request);
  }

  async getCorrections(
    id: string,
  ): Promise<import("../../domain/entities/AttendanceRecord").AttendanceCorrectionHistory[]> {
    return this.service.getCorrections(id);
  }

  async approveOvertime(
    id: string,
    request: import("../../domain/entities/AttendanceRecord").ApproveOvertimeRequest,
  ): Promise<void> {
    return this.service.approveOvertime(id, request);
  }

  async confirmAbsence(
    request: import("../../domain/entities/AttendanceRecord").ConfirmAbsenceRequest,
  ): Promise<{ id: string }> {
    return this.service.confirmAbsence(request);
  }

  async getPeriodSummary(
    params: import("../../domain/entities/AttendanceRecord").PeriodSummaryParams,
  ): Promise<import("../../domain/entities/AttendanceRecord").PeriodAttendanceReport> {
    const dto = await this.service.getPeriodSummary(params);
    return AttendanceMapper.toPeriodReport(
      dto as unknown as import("../models/attendance.models").PeriodAttendanceReportDto,
    );
  }
}
type CsvImportResultDto = CsvImportExecutionResult;
