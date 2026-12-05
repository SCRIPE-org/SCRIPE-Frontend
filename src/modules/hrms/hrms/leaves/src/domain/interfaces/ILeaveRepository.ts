import type { LeaveType } from "../entities/LeaveType";
import type { PublicHoliday } from "../entities/PublicHoliday";
import type { LeaveBalance } from "../entities/LeaveBalance";
import type { LeaveBalanceMovement } from "../entities/LeaveBalanceMovement";
import type { LeaveRequest } from "../entities/LeaveRequest";
import type {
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
} from "./ILeaveService";
import type { AnnualLeaveCalculationPreviewModel } from "../../data/models/AnnualLeaveCalculationPreviewModel";

export interface PagedLeaveBalances {
  items: LeaveBalance[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PagedLeaveRequests {
  items: LeaveRequest[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ILeaveRepository {
  // Leave Types
  getLeaveTypes(includeInactive?: boolean): Promise<LeaveType[]>;
  getLeaveTypeById(id: string): Promise<LeaveType>;
  createLeaveType(data: Record<string, unknown>): Promise<{ id: string }>;
  updateLeaveType(id: string, data: Record<string, unknown>): Promise<void>;
  seedDefaultLeaveTypes(): Promise<void>;

  // Public Holidays
  getPublicHolidays(year?: number, branchId?: string): Promise<PublicHoliday[]>;
  createPublicHoliday(data: Record<string, unknown>): Promise<{ id: string }>;
  updatePublicHoliday(id: string, data: Record<string, unknown>): Promise<void>;
  deletePublicHoliday(id: string): Promise<void>;

  // Leave Balances
  getLeaveBalances(params: LeaveBalanceListParams): Promise<PagedLeaveBalances>;
  getStaffLeaveBalance(staffMemberId: string, year?: number): Promise<LeaveBalance>;
  getLeaveMovements(staffMemberId: string, year?: number): Promise<LeaveBalanceMovement[]>;
  adjustBalance(
    staffMemberId: string,
    year: number,
    payload: AdjustBalancePayload,
  ): Promise<LeaveBalanceMovement>;
  setOpeningBalance(
    staffMemberId: string,
    year: number,
    payload: SetOpeningBalancePayload,
  ): Promise<LeaveBalance>;
  calculateEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<LeaveBalance>;
  previewEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel>;

  // Leave Requests
  getLeaveRequests(params: LeaveRequestListParams): Promise<PagedLeaveRequests>;
  getLeaveRequestById(id: string): Promise<LeaveRequest>;
  submitLeaveRequest(payload: CreateLeaveRequestPayload): Promise<LeaveRequest>;
  approveLeaveRequest(id: string, payload: ApproveLeaveRequestPayload): Promise<LeaveRequest>;
  rejectLeaveRequest(id: string, payload: RejectLeaveRequestPayload): Promise<LeaveRequest>;
  cancelLeaveRequest(id: string, payload: CancelLeaveRequestPayload): Promise<LeaveRequest>;

  // Sprint 03: Calculation, Reconciliation, Carryover, Settlement & Reports
  calculateWorkingDays(payload: CalculateWorkingDaysRequest): Promise<CalculateWorkingDaysResponse>;
  executeCarryover(payload: ExecuteCarryoverRequest): Promise<ExecuteCarryoverResponse>;
  recordSettlement(payload: RecordLeaveSettlementRequest): Promise<RecordLeaveSettlementResponse>;
  getSummaryReport(year: number, branchId?: string): Promise<LeaveBalancesSummaryReportResponse>;
  getUpcomingApprovedLeaves(
    daysAhead?: number,
    branchId?: string,
  ): Promise<UpcomingApprovedLeaveItem[]>;
}
