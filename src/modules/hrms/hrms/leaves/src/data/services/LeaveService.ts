import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { toLocalDateInputValue } from "../../../../shared/utils/hrmsDateFormat";
import {
  LeaveTypeModel,
  PublicHolidayModel,
  LeaveBalanceModel,
  LeaveBalanceMovementModel,
  AnnualLeaveCalculationPreviewModel,
  LeaveRequestModel,
  type LeaveTypeJson,
  type PublicHolidayJson,
  type LeaveBalanceJson,
  type LeaveBalanceMovementJson,
  type AnnualLeaveCalculationPreviewJson,
  type LeaveRequestJson,
  type LeaveRequestListJson,
} from "../models";
import type {
  ILeaveService,
  LeaveBalanceListParams,
  LeaveBalanceListResult,
  AdjustBalancePayload,
  SetOpeningBalancePayload,
  CalculateEntitlementPayload,
  LeaveRequestListParams,
  LeaveRequestListResult,
  CreateLeaveRequestPayload,
  ApproveLeaveRequestPayload,
  RejectLeaveRequestPayload,
  CancelLeaveRequestPayload,
  CalculateWorkingDaysRequest,
  CalculateWorkingDaysResponse,
  ExecuteCarryoverRequest,
  ExecuteCarryoverResponse,
  RecordLeaveSettlementRequest,
  RecordLeaveSettlementResponse,
  LeaveBalancesSummaryReportResponse,
  UpcomingApprovedLeaveItem,
} from "../../domain/interfaces/ILeaveService";
import { LEAVE_ENDPOINTS } from "./leave.endpoints";

interface PagedBalancesResponseJson {
  items: LeaveBalanceJson[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface PagedLeaveRequestsResponseJson {
  items: LeaveRequestListJson[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export class LeaveService implements ILeaveService {
  constructor(private readonly api: IApiService) {}

  // ── Leave Types ──────────────────────────────────────────────────────────

  async getLeaveTypes(includeInactive = false): Promise<LeaveTypeModel[]> {
    const url = buildUrl(LEAVE_ENDPOINTS.TYPES, { includeInactive });
    const response = await this.api.get<LeaveTypeJson[]>(url);
    return (response || []).map((json) => LeaveTypeModel.fromJson(json));
  }

  async getLeaveTypeById(id: string): Promise<LeaveTypeModel> {
    const json = await this.api.get<LeaveTypeJson>(LEAVE_ENDPOINTS.TYPE_BY_ID(id));
    return LeaveTypeModel.fromJson(json);
  }

  async createLeaveType(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(LEAVE_ENDPOINTS.TYPES, data);
  }

  async updateLeaveType(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(LEAVE_ENDPOINTS.TYPE_BY_ID(id), data);
  }

  async seedDefaultLeaveTypes(): Promise<void> {
    await this.api.post(LEAVE_ENDPOINTS.SEED_DEFAULT_TYPES, {});
  }

  // ── Public Holidays ──────────────────────────────────────────────────────

  async getPublicHolidays(year?: number, branchId?: string): Promise<PublicHolidayModel[]> {
    const url = buildUrl(LEAVE_ENDPOINTS.HOLIDAYS, { year, branchId });
    const response = await this.api.get<PublicHolidayJson[]>(url);
    return (response || []).map((json) => PublicHolidayModel.fromJson(json));
  }

  async createPublicHoliday(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(LEAVE_ENDPOINTS.HOLIDAYS, data);
  }

  async updatePublicHoliday(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(LEAVE_ENDPOINTS.HOLIDAY_BY_ID(id), data);
  }

  async deletePublicHoliday(id: string): Promise<void> {
    await this.api.delete(LEAVE_ENDPOINTS.HOLIDAY_BY_ID(id));
  }

  // ── Leave Balances ───────────────────────────────────────────────────────

  async getLeaveBalances(params: LeaveBalanceListParams): Promise<LeaveBalanceListResult> {
    const url = buildUrl(LEAVE_ENDPOINTS.BALANCES, {
      year: params.year,
      branchId: params.branchId,
      departmentId: params.departmentId,
      search: params.search,
      page: params.page,
      pageSize: params.pageSize,
    });
    const response = await this.api.get<PagedBalancesResponseJson>(url);
    return {
      items: (response?.items || []).map((json) => LeaveBalanceModel.fromJson(json)),
      totalCount: response?.totalCount || 0,
      page: response?.page || 1,
      pageSize: response?.pageSize || 20,
      totalPages: response?.totalPages || 0,
      hasNextPage: response?.hasNextPage || false,
      hasPreviousPage: response?.hasPreviousPage || false,
    };
  }

  async getStaffLeaveBalance(staffMemberId: string, year?: number): Promise<LeaveBalanceModel> {
    const url = buildUrl(LEAVE_ENDPOINTS.STAFF_BALANCE(staffMemberId), { year });
    const json = await this.api.get<LeaveBalanceJson>(url);
    return LeaveBalanceModel.fromJson(json);
  }

  async getLeaveMovements(
    staffMemberId: string,
    year?: number,
  ): Promise<LeaveBalanceMovementModel[]> {
    const url = buildUrl(LEAVE_ENDPOINTS.STAFF_MOVEMENTS(staffMemberId), { year });
    const response = await this.api.get<LeaveBalanceMovementJson[]>(url);
    return (response || []).map((json) => LeaveBalanceMovementModel.fromJson(json));
  }

  async adjustBalance(
    staffMemberId: string,
    year: number,
    payload: AdjustBalancePayload,
  ): Promise<LeaveBalanceMovementModel> {
    const url = buildUrl(LEAVE_ENDPOINTS.ADJUST_BALANCE(staffMemberId), { year });
    const json = await this.api.post<LeaveBalanceMovementJson>(url, payload);
    return LeaveBalanceMovementModel.fromJson(json);
  }

  async setOpeningBalance(
    staffMemberId: string,
    year: number,
    payload: SetOpeningBalancePayload,
  ): Promise<LeaveBalanceModel> {
    const url = buildUrl(LEAVE_ENDPOINTS.SET_OPENING(staffMemberId), { year });
    const json = await this.api.post<LeaveBalanceJson>(url, payload);
    return LeaveBalanceModel.fromJson(json);
  }

  async calculateEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<LeaveBalanceModel> {
    const url = buildUrl(LEAVE_ENDPOINTS.CALCULATE_ENTITLEMENT(staffMemberId), { year });
    const json = await this.api.post<LeaveBalanceJson>(url, payload);
    return LeaveBalanceModel.fromJson(json);
  }

  async previewEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel> {
    const url = buildUrl(LEAVE_ENDPOINTS.PREVIEW_ENTITLEMENT(staffMemberId), { year });
    const json = await this.api.post<AnnualLeaveCalculationPreviewJson>(url, payload);
    return AnnualLeaveCalculationPreviewModel.fromJson(json);
  }

  // ── Leave Requests ───────────────────────────────────────────────────────

  async getLeaveRequests(params: LeaveRequestListParams): Promise<LeaveRequestListResult> {
    const url = buildUrl(LEAVE_ENDPOINTS.REQUESTS, {
      staffMemberId: params.staffMemberId,
      branchId: params.branchId,
      leaveTypeId: params.leaveTypeId,
      status: params.status,
      fromDate: params.fromDate,
      toDate: params.toDate,
      page: params.page,
      pageSize: params.pageSize,
    });
    const response = await this.api.get<PagedLeaveRequestsResponseJson>(url);
    return {
      items: (response?.items || []).map((json) => LeaveRequestModel.fromJson(json)),
      totalCount: response?.totalCount || 0,
      page: response?.page || 1,
      pageSize: response?.pageSize || 20,
      totalPages: response?.totalPages || 0,
      hasNextPage: response?.hasNextPage || false,
      hasPreviousPage: response?.hasPreviousPage || false,
    };
  }

  async getLeaveRequestById(id: string): Promise<LeaveRequestModel> {
    const json = await this.api.get<LeaveRequestJson>(LEAVE_ENDPOINTS.REQUEST_BY_ID(id));
    return LeaveRequestModel.fromJson(json);
  }

  async submitLeaveRequest(payload: CreateLeaveRequestPayload): Promise<LeaveRequestModel> {
    const json = await this.api.post<LeaveRequestJson>(LEAVE_ENDPOINTS.REQUESTS, payload);
    return LeaveRequestModel.fromJson(json);
  }

  async approveLeaveRequest(
    id: string,
    payload: ApproveLeaveRequestPayload,
  ): Promise<LeaveRequestModel> {
    const json = await this.api.post<LeaveRequestJson>(
      LEAVE_ENDPOINTS.APPROVE_REQUEST(id),
      payload,
    );
    return LeaveRequestModel.fromJson(json);
  }

  async rejectLeaveRequest(
    id: string,
    payload: RejectLeaveRequestPayload,
  ): Promise<LeaveRequestModel> {
    const json = await this.api.post<LeaveRequestJson>(LEAVE_ENDPOINTS.REJECT_REQUEST(id), payload);
    return LeaveRequestModel.fromJson(json);
  }

  async cancelLeaveRequest(
    id: string,
    payload: CancelLeaveRequestPayload,
  ): Promise<LeaveRequestModel> {
    const json = await this.api.post<LeaveRequestJson>(LEAVE_ENDPOINTS.CANCEL_REQUEST(id), payload);
    return LeaveRequestModel.fromJson(json);
  }

  // ── Sprint 03: Calculation, Reconciliation, Carryover, Settlement & Reports ──

  async calculateWorkingDays(
    payload: CalculateWorkingDaysRequest,
  ): Promise<CalculateWorkingDaysResponse> {
    const raw = await this.api.post<Record<string, any>>(
      LEAVE_ENDPOINTS.CALCULATE_WORKING_DAYS,
      payload,
    );
    const items = Array.isArray(raw.breakdown)
      ? raw.breakdown
      : Array.isArray(raw.breakdowns)
        ? raw.breakdowns.map((b: Record<string, any>) => ({
            date: b.date,
            dayOfWeek: String(b.dayOfWeek ?? ""),
            isWorkingDay: Boolean(b.isWorkingDay ?? b.isChargeableWorkingDay),
            isHoliday: Boolean(b.isHoliday ?? b.isPublicHoliday),
            isChargeable: Boolean(b.isChargeable ?? b.isChargeableWorkingDay),
            holidayName: b.holidayName ?? null,
            shiftName: b.shiftName ?? raw.scheduleName ?? null,
            reason: b.reason ?? b.notes ?? null,
          }))
        : [];

    return {
      staffMemberId: raw.staffMemberId ?? payload.staffMemberId,
      startDate: raw.startDate ?? payload.startDate,
      endDate: raw.endDate ?? payload.endDate,
      calendarDays: raw.calendarDays ?? raw.totalCalendarDays ?? 0,
      workingDaysCount: raw.workingDaysCount ?? raw.totalChargeableDays ?? 0,
      holidaysCount: raw.holidaysCount ?? raw.publicHolidaysCount ?? 0,
      restDaysCount: raw.restDaysCount ?? 0,
      hasAssignedSchedule: Boolean(raw.hasAssignedSchedule ?? raw.hasScheduleAssigned),
      requiresReview: Boolean(raw.requiresReview ?? raw.reviewRequired),
      reviewReason: raw.reviewReason ?? null,
      breakdown: items,
    };
  }

  async executeCarryover(payload: ExecuteCarryoverRequest): Promise<ExecuteCarryoverResponse> {
    const raw = await this.api.post<Record<string, any>>(LEAVE_ENDPOINTS.CARRYOVER, payload);
    const staffList = Array.isArray(raw.staffCarriedOver) ? raw.staffCarriedOver : [];
    return {
      fromYear: raw.fromYear ?? payload.fromYear,
      toYear: raw.toYear ?? payload.toYear,
      processedCount: raw.processedCount ?? staffList.length ?? 0,
      totalDaysCarriedOver: raw.totalDaysCarriedOver ?? 0,
      totalDaysExpired: raw.totalDaysExpired ?? raw.totalOutstandingUncarriedDays ?? 0,
      totalOutstandingUncarriedDays: raw.totalOutstandingUncarriedDays,
      employeesRequiringReviewCount: raw.employeesRequiringReviewCount,
      staffCarriedOver: staffList.map((item: Record<string, any>) => ({
        staffMemberId: item.staffMemberId,
        employeeCode: item.employeeCode ?? "",
        fullName: item.fullName ?? item.staffFullName ?? "",
        daysCarriedOver: item.daysCarriedOver ?? 0,
        daysExpired: item.daysExpired ?? item.uncarriedDays ?? 0,
      })),
    };
  }

  async recordSettlement(
    payload: RecordLeaveSettlementRequest,
  ): Promise<RecordLeaveSettlementResponse> {
    const leaveYear = payload.leaveYear ?? payload.year;
    const settledDays = payload.settledDays ?? payload.daysToSettle;
    const reason = (payload.reason ?? payload.notes ?? "").trim() || "Annual leave settlement";
    const raw = await this.api.post<Record<string, any>>(LEAVE_ENDPOINTS.SETTLEMENT, {
      staffMemberId: payload.staffMemberId,
      leaveYear,
      settledDays,
      reason,
      idempotencyKey: payload.idempotencyKey,
    });
    return {
      leaveBalanceId: raw.leaveBalanceId ?? "",
      staffMemberId: raw.staffMemberId ?? payload.staffMemberId,
      year: raw.year ?? raw.leaveYear ?? leaveYear,
      daysSettled: raw.daysSettled ?? raw.settledDays ?? settledDays,
      remainingDays: raw.remainingDays ?? raw.outstandingDaysAfter ?? 0,
      outstandingDaysBefore: raw.outstandingDaysBefore,
      outstandingDaysAfter: raw.outstandingDaysAfter,
      notes: raw.notes ?? raw.reason ?? reason,
      recordedAt: raw.recordedAt ?? new Date().toISOString(),
    };
  }

  async getSummaryReport(
    year: number,
    branchId?: string,
  ): Promise<LeaveBalancesSummaryReportResponse> {
    const url = buildUrl(LEAVE_ENDPOINTS.REPORTS_SUMMARY, { year, branchId });
    const raw = await this.api.get<Record<string, any>>(url);
    const rawItems = Array.isArray(raw.items) ? raw.items : [];
    return {
      year: raw.year ?? raw.leaveYear ?? year,
      branchId: raw.branchId ?? branchId ?? null,
      totalStaffCount: raw.totalStaffCount ?? raw.totalEmployees ?? rawItems.length ?? 0,
      totalEntitledDays: raw.totalEntitledDays ?? 0,
      totalUsedDays: raw.totalUsedDays ?? 0,
      totalRemainingDays: raw.totalRemainingDays ?? 0,
      averageUtilizationRate: raw.averageUtilizationRate ?? raw.averageUtilizationPercentage ?? 0,
      balancesRequiringReviewCount: raw.balancesRequiringReviewCount ?? raw.needsReviewCount ?? 0,
      staffWithLowBalanceCount: raw.staffWithLowBalanceCount ?? raw.lowBalanceCount ?? 0,
      items: rawItems.map((item: Record<string, any>) => ({
        staffMemberId: item.staffMemberId,
        employeeCode: item.employeeCode ?? "",
        fullName: item.fullName ?? item.staffFullName ?? "",
        departmentName: item.departmentName ?? null,
        branchName: item.branchName ?? null,
        entitledDays: item.entitledDays ?? 0,
        carriedOverDays: item.carriedOverDays ?? 0,
        usedDays: item.usedDays ?? 0,
        remainingDays: item.remainingDays ?? 0,
        utilizationRate: item.utilizationRate ?? item.utilizationPercentage ?? 0,
        requiresReview: Boolean(item.requiresReview),
      })),
    };
  }

  async getUpcomingApprovedLeaves(
    daysAhead?: number,
    branchId?: string,
  ): Promise<UpcomingApprovedLeaveItem[]> {
    const horizon = daysAhead && daysAhead > 0 ? daysAhead : 30;
    const today = new Date();
    const end = new Date(today.getTime() + horizon * 24 * 60 * 60 * 1000);
    const fromDate = toLocalDateInputValue(today);
    const toDate = toLocalDateInputValue(end);
    const url = buildUrl(LEAVE_ENDPOINTS.REPORTS_UPCOMING, {
      fromDate,
      toDate,
      branchId,
    });
    const raw = await this.api.get<Array<Record<string, any>>>(url);
    const list = Array.isArray(raw) ? raw : [];
    return list.map((item) => ({
      leaveRequestId: item.leaveRequestId,
      staffMemberId: item.staffMemberId,
      employeeCode: item.employeeCode ?? "",
      fullName: item.fullName ?? item.staffFullName ?? "",
      departmentName: item.departmentName ?? null,
      branchName: item.branchName ?? null,
      leaveTypeNameEn: item.leaveTypeNameEn ?? item.leaveTypeName ?? "",
      leaveTypeNameAr: item.leaveTypeNameAr ?? item.leaveTypeName ?? "",
      startDate: item.startDate,
      endDate: item.endDate,
      totalDays: item.totalDays ?? 0,
      reason: item.reason ?? "",
    }));
  }
}
