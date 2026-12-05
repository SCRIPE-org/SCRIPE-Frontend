import {
  AttendanceRecord,
  type AttendanceSource,
  type AttendanceStatus,
} from "../../domain/entities/AttendanceRecord";
import { StaffScheduleAssignment } from "../../domain/entities/StaffScheduleAssignment";
import { StaffShiftAssignment } from "../../domain/entities/StaffShiftAssignment";
import type {
  AttendanceRecordDto,
  StaffScheduleAssignmentDto,
  StaffShiftAssignmentDto,
} from "../models/attendance.models";

export class AttendanceMapper {
  static toRecordEntity(dto: AttendanceRecordDto): AttendanceRecord {
    return new AttendanceRecord({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      staffMemberName: dto.staffMemberName ?? "—",
      employeeCode: dto.employeeCode ?? "—",
      homeBranchId: dto.homeBranchId ?? null,
      homeBranchName: dto.homeBranchName ?? null,
      date: dto.date,
      checkInTime: dto.checkInTime ?? null,
      checkOutTime: dto.checkOutTime ?? null,
      totalWorkedHours: dto.totalWorkedHours ?? 0,
      source: (dto.source ?? "Manual") as AttendanceSource,
      status: (dto.status ?? "Present") as AttendanceStatus,
      shiftOrScheduleName: dto.shiftOrScheduleName ?? null,
      workScheduleId: dto.workScheduleId ?? null,
      workScheduleName: dto.workScheduleName ?? null,
      shiftTemplateId: dto.shiftTemplateId ?? null,
      shiftTemplateName: dto.shiftTemplateName ?? null,
      timezone: dto.timezone ?? "UTC",
      externalRowKey: dto.externalRowKey ?? null,
      notes: dto.notes ?? null,
      isManuallyCorrected: Boolean(dto.isManuallyCorrected),
      lateMinutes: dto.lateMinutes ?? 0,
      earlyDepartureMinutes: dto.earlyDepartureMinutes ?? 0,
      isLateWithinGrace: Boolean(dto.isLateWithinGrace),
      isLateExceedingGrace: Boolean(dto.isLateExceedingGrace),
      isEarlyDepartureWithinGrace: Boolean(dto.isEarlyDepartureWithinGrace),
      isEarlyDepartureExceedingGrace: Boolean(dto.isEarlyDepartureExceedingGrace),
      recordedOvertimeMinutes: dto.recordedOvertimeMinutes ?? 0,
      approvedOvertimeMinutes: dto.approvedOvertimeMinutes ?? 0,
      isOvertimeApproved: Boolean(dto.isOvertimeApproved),
      overtimeApprovedByUserId: dto.overtimeApprovedByUserId ?? null,
      overtimeApprovedAt: dto.overtimeApprovedAt ?? null,
      overtimeApprovalNotes: dto.overtimeApprovalNotes ?? null,
      isConfirmedAbsence: Boolean(dto.isConfirmedAbsence),
      confirmedAbsenceReason: dto.confirmedAbsenceReason ?? null,
      confirmedAbsenceByUserId: dto.confirmedAbsenceByUserId ?? null,
      confirmedAbsenceAt: dto.confirmedAbsenceAt ?? null,
      corrections: dto.corrections ?? [],
      createdAt: dto.createdAt,
      modifiedAt: dto.modifiedAt ?? null,
    });
  }

  static toScheduleAssignmentEntity(dto: StaffScheduleAssignmentDto): StaffScheduleAssignment {
    return new StaffScheduleAssignment({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      staffMemberName: dto.staffMemberName ?? "—",
      employeeCode: dto.employeeCode ?? "—",
      workScheduleId: dto.workScheduleId,
      workScheduleName: dto.workScheduleName ?? "—",
      workScheduleCode: dto.workScheduleCode ?? "—",
      weeklyHours: dto.weeklyHours ?? 0,
      effectiveStartDate: dto.effectiveStartDate,
      effectiveEndDate: dto.effectiveEndDate ?? null,
      isPrimary: Boolean(dto.isPrimary),
      isActive: Boolean(dto.isActive),
      notes: dto.notes ?? null,
      createdAt: dto.createdAt,
      modifiedAt: dto.modifiedAt ?? null,
    });
  }

  static toShiftAssignmentEntity(dto: StaffShiftAssignmentDto): StaffShiftAssignment {
    return new StaffShiftAssignment({
      id: dto.id,
      staffMemberId: dto.staffMemberId,
      staffMemberName: dto.staffMemberName ?? "—",
      employeeCode: dto.employeeCode ?? "—",
      shiftTemplateId: dto.shiftTemplateId,
      shiftTemplateName: dto.shiftTemplateName ?? "—",
      shiftTemplateCode: dto.shiftTemplateCode ?? "—",
      date: dto.date,
      customStartTime: dto.customStartTime ?? null,
      customEndTime: dto.customEndTime ?? null,
      isOvernight: Boolean(dto.isOvernight),
      durationHours: dto.durationHours ?? 0,
      colorHex: dto.colorHex ?? null,
      notes: dto.notes ?? null,
      createdAt: dto.createdAt,
      modifiedAt: dto.modifiedAt ?? null,
    });
  }

  static toPeriodReport(
    dto: import("../models/attendance.models").PeriodAttendanceReportDto,
  ): import("../../domain/entities/AttendanceRecord").PeriodAttendanceReport {
    return {
      startDate: dto.startDate,
      endDate: dto.endDate,
      totalStaffCount: dto.totalStaffCount,
      totalHoursWorked: dto.totalHoursWorked,
      totalHoursExpected: dto.totalHoursExpected,
      totalHoursVariance: dto.totalHoursVariance,
      totalOvertimeMinutesRecorded: dto.totalOvertimeMinutesRecorded,
      totalOvertimeMinutesApproved: dto.totalOvertimeMinutesApproved,
      summaries: (dto.summaries ?? []).map((s) => ({
        staffMemberId: s.staffMemberId,
        staffMemberName: s.staffMemberName ?? "—",
        employeeCode: s.employeeCode ?? "—",
        homeBranchId: s.homeBranchId ?? null,
        homeBranchName: s.homeBranchName ?? null,
        scheduledDaysCount: s.scheduledDaysCount ?? 0,
        presentDaysCount: s.presentDaysCount ?? 0,
        lateDaysCount: s.lateDaysCount ?? 0,
        earlyDepartureDaysCount: s.earlyDepartureDaysCount ?? 0,
        incompleteDaysCount: s.incompleteDaysCount ?? 0,
        confirmedAbsenceDaysCount: s.confirmedAbsenceDaysCount ?? 0,
        totalWorkedHours: s.totalWorkedHours ?? 0,
        expectedWorkHours: s.expectedWorkHours ?? 0,
        hoursVariance: s.hoursVariance ?? 0,
        recordedOvertimeMinutes: s.recordedOvertimeMinutes ?? 0,
        approvedOvertimeMinutes: s.approvedOvertimeMinutes ?? 0,
        reviewRequiredCount: s.reviewRequiredCount ?? 0,
      })),
    };
  }
}
