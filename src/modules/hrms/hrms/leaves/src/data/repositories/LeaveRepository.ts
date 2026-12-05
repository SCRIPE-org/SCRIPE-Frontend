import type {
  ILeaveRepository,
  PagedLeaveBalances,
  PagedLeaveRequests,
} from "../../domain/interfaces/ILeaveRepository";
import type {
  ILeaveService,
  LeaveBalanceListParams,
  AdjustBalancePayload,
  SetOpeningBalancePayload,
  CalculateEntitlementPayload,
  LeaveRequestListParams,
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
import { LeaveType } from "../../domain/entities/LeaveType";
import { PublicHoliday } from "../../domain/entities/PublicHoliday";
import { LeaveBalance } from "../../domain/entities/LeaveBalance";
import { LeaveBalanceMovement } from "../../domain/entities/LeaveBalanceMovement";
import { LeaveRequest } from "../../domain/entities/LeaveRequest";
import type { AnnualLeaveCalculationPreviewModel } from "../models";

export class LeaveRepository implements ILeaveRepository {
  constructor(private readonly service: ILeaveService) {}

  // ── Leave Types ──────────────────────────────────────────────────────────

  async getLeaveTypes(includeInactive = false): Promise<LeaveType[]> {
    const models = await this.service.getLeaveTypes(includeInactive);
    return models.map((m) => new LeaveType(m.data));
  }

  async getLeaveTypeById(id: string): Promise<LeaveType> {
    const model = await this.service.getLeaveTypeById(id);
    return new LeaveType(model.data);
  }

  async createLeaveType(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.service.createLeaveType(data);
  }

  async updateLeaveType(id: string, data: Record<string, unknown>): Promise<void> {
    await this.service.updateLeaveType(id, data);
  }

  async seedDefaultLeaveTypes(): Promise<void> {
    await this.service.seedDefaultLeaveTypes();
  }

  // ── Public Holidays ──────────────────────────────────────────────────────

  async getPublicHolidays(year?: number, branchId?: string): Promise<PublicHoliday[]> {
    const models = await this.service.getPublicHolidays(year, branchId);
    return models.map((m) => new PublicHoliday(m.data));
  }

  async createPublicHoliday(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.service.createPublicHoliday(data);
  }

  async updatePublicHoliday(id: string, data: Record<string, unknown>): Promise<void> {
    await this.service.updatePublicHoliday(id, data);
  }

  async deletePublicHoliday(id: string): Promise<void> {
    await this.service.deletePublicHoliday(id);
  }

  // ── Leave Balances ───────────────────────────────────────────────────────

  async getLeaveBalances(params: LeaveBalanceListParams): Promise<PagedLeaveBalances> {
    const result = await this.service.getLeaveBalances(params);
    return {
      items: result.items.map((m) => new LeaveBalance(m.data)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getStaffLeaveBalance(staffMemberId: string, year?: number): Promise<LeaveBalance> {
    const model = await this.service.getStaffLeaveBalance(staffMemberId, year);
    return new LeaveBalance(model.data);
  }

  async getLeaveMovements(staffMemberId: string, year?: number): Promise<LeaveBalanceMovement[]> {
    const models = await this.service.getLeaveMovements(staffMemberId, year);
    return models.map((m) => new LeaveBalanceMovement(m.data));
  }

  async adjustBalance(
    staffMemberId: string,
    year: number,
    payload: AdjustBalancePayload,
  ): Promise<LeaveBalanceMovement> {
    const model = await this.service.adjustBalance(staffMemberId, year, payload);
    return new LeaveBalanceMovement(model.data);
  }

  async setOpeningBalance(
    staffMemberId: string,
    year: number,
    payload: SetOpeningBalancePayload,
  ): Promise<LeaveBalance> {
    const model = await this.service.setOpeningBalance(staffMemberId, year, payload);
    return new LeaveBalance(model.data);
  }

  async calculateEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<LeaveBalance> {
    const model = await this.service.calculateEntitlement(staffMemberId, year, payload);
    return new LeaveBalance(model.data);
  }

  async previewEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel> {
    return this.service.previewEntitlement(staffMemberId, year, payload);
  }

  // ── Leave Requests ───────────────────────────────────────────────────────

  async getLeaveRequests(params: LeaveRequestListParams): Promise<PagedLeaveRequests> {
    const result = await this.service.getLeaveRequests(params);
    return {
      items: result.items.map((m) => new LeaveRequest(m.data)),
      totalCount: result.totalCount,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
      hasNextPage: result.hasNextPage,
      hasPreviousPage: result.hasPreviousPage,
    };
  }

  async getLeaveRequestById(id: string): Promise<LeaveRequest> {
    const model = await this.service.getLeaveRequestById(id);
    return new LeaveRequest(model.data);
  }

  async submitLeaveRequest(payload: CreateLeaveRequestPayload): Promise<LeaveRequest> {
    const model = await this.service.submitLeaveRequest(payload);
    return new LeaveRequest(model.data);
  }

  async approveLeaveRequest(
    id: string,
    payload: ApproveLeaveRequestPayload,
  ): Promise<LeaveRequest> {
    const model = await this.service.approveLeaveRequest(id, payload);
    return new LeaveRequest(model.data);
  }

  async rejectLeaveRequest(id: string, payload: RejectLeaveRequestPayload): Promise<LeaveRequest> {
    const model = await this.service.rejectLeaveRequest(id, payload);
    return new LeaveRequest(model.data);
  }

  async cancelLeaveRequest(id: string, payload: CancelLeaveRequestPayload): Promise<LeaveRequest> {
    const model = await this.service.cancelLeaveRequest(id, payload);
    return new LeaveRequest(model.data);
  }

  // ── Sprint 03: Calculation, Reconciliation, Carryover, Settlement & Reports ──

  async calculateWorkingDays(
    payload: CalculateWorkingDaysRequest,
  ): Promise<CalculateWorkingDaysResponse> {
    return this.service.calculateWorkingDays(payload);
  }

  async executeCarryover(payload: ExecuteCarryoverRequest): Promise<ExecuteCarryoverResponse> {
    return this.service.executeCarryover(payload);
  }

  async recordSettlement(
    payload: RecordLeaveSettlementRequest,
  ): Promise<RecordLeaveSettlementResponse> {
    return this.service.recordSettlement(payload);
  }

  async getSummaryReport(
    year: number,
    branchId?: string,
  ): Promise<LeaveBalancesSummaryReportResponse> {
    return this.service.getSummaryReport(year, branchId);
  }

  async getUpcomingApprovedLeaves(
    daysAhead?: number,
    branchId?: string,
  ): Promise<UpcomingApprovedLeaveItem[]> {
    return this.service.getUpcomingApprovedLeaves(daysAhead, branchId);
  }
}
