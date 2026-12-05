import type {
  LeaveTypeModel,
  PublicHolidayModel,
  LeaveBalanceModel,
  LeaveBalanceMovementModel,
  AnnualLeaveCalculationPreviewModel,
  LeaveRequestModel,
  LeaveRequestListModel,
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
} from "../../data/models";

export type {
  AnnualLeaveCalculationPreviewModel,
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
};

export interface LeaveBalanceListParams {
  year?: number;
  branchId?: string;
  departmentId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface LeaveBalanceListResult {
  items: LeaveBalanceModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdjustBalancePayload {
  amountDays: number;
  reason: string;
  idempotencyKey?: string;
}

export interface SetOpeningBalancePayload {
  openingBalanceDays: number;
  reason: string;
}

export interface CalculateEntitlementPayload {
  priorServiceYears?: number;
  hasVerifiedDisability?: boolean;
  isHazardousLocation?: boolean;
  companyPolicyDaysOverride?: number;
}

export interface LeaveRequestListParams {
  staffMemberId?: string;
  branchId?: string;
  leaveTypeId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export interface LeaveRequestListResult {
  items: LeaveRequestListModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ILeaveService {
  // Leave Types
  getLeaveTypes(includeInactive?: boolean): Promise<LeaveTypeModel[]>;
  getLeaveTypeById(id: string): Promise<LeaveTypeModel>;
  createLeaveType(data: Record<string, unknown>): Promise<{ id: string }>;
  updateLeaveType(id: string, data: Record<string, unknown>): Promise<void>;
  seedDefaultLeaveTypes(): Promise<void>;

  // Public Holidays
  getPublicHolidays(year?: number, branchId?: string): Promise<PublicHolidayModel[]>;
  createPublicHoliday(data: Record<string, unknown>): Promise<{ id: string }>;
  updatePublicHoliday(id: string, data: Record<string, unknown>): Promise<void>;
  deletePublicHoliday(id: string): Promise<void>;

  // Leave Balances
  getLeaveBalances(params: LeaveBalanceListParams): Promise<LeaveBalanceListResult>;
  getStaffLeaveBalance(staffMemberId: string, year?: number): Promise<LeaveBalanceModel>;
  getLeaveMovements(staffMemberId: string, year?: number): Promise<LeaveBalanceMovementModel[]>;
  adjustBalance(
    staffMemberId: string,
    year: number,
    payload: AdjustBalancePayload,
  ): Promise<LeaveBalanceMovementModel>;
  setOpeningBalance(
    staffMemberId: string,
    year: number,
    payload: SetOpeningBalancePayload,
  ): Promise<LeaveBalanceModel>;
  calculateEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<LeaveBalanceModel>;
  previewEntitlement(
    staffMemberId: string,
    year: number,
    payload: CalculateEntitlementPayload,
  ): Promise<AnnualLeaveCalculationPreviewModel>;

  // Leave Requests
  getLeaveRequests(params: LeaveRequestListParams): Promise<LeaveRequestListResult>;
  getLeaveRequestById(id: string): Promise<LeaveRequestModel>;
  submitLeaveRequest(payload: CreateLeaveRequestPayload): Promise<LeaveRequestModel>;
  approveLeaveRequest(id: string, payload: ApproveLeaveRequestPayload): Promise<LeaveRequestModel>;
  rejectLeaveRequest(id: string, payload: RejectLeaveRequestPayload): Promise<LeaveRequestModel>;
  cancelLeaveRequest(id: string, payload: CancelLeaveRequestPayload): Promise<LeaveRequestModel>;

  // Sprint 03: Calculation, Carryover, Settlement & Reports
  calculateWorkingDays(payload: CalculateWorkingDaysRequest): Promise<CalculateWorkingDaysResponse>;
  executeCarryover(payload: ExecuteCarryoverRequest): Promise<ExecuteCarryoverResponse>;
  recordSettlement(payload: RecordLeaveSettlementRequest): Promise<RecordLeaveSettlementResponse>;
  getSummaryReport(year: number, branchId?: string): Promise<LeaveBalancesSummaryReportResponse>;
  getUpcomingApprovedLeaves(
    daysAhead?: number,
    branchId?: string,
  ): Promise<UpcomingApprovedLeaveItem[]>;
}
