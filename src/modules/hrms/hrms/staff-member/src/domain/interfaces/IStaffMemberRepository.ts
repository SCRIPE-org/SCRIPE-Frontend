/**
 * IStaffMemberRepository Interface
 *
 * Defines the contract for StaffMember / Employee data access.
 */
import type { StaffMember } from "../entities/StaffMember";
import type { EmploymentLifecycleChange } from "../entities/EmploymentLifecycleChange";
import type { IdentityAccountSearchResult, OptionItem } from "./IStaffMemberService";
import type {
  TransferEmployeeRequestJson,
  ChangeEmployeeJobRequestJson,
  ChangeEmployeeManagerRequestJson,
  EvaluateProbationRequestJson,
  TerminateEmploymentRequestJson,
} from "../../data/models/EmploymentLifecycleModel";

/**
 * Filter and pagination parameters for Employee Directory
 */
export interface StaffMemberListParams {
  page: number;
  pageSize: number;
  search?: string;
  homeBranchId?: string;
  primaryDepartmentId?: string;
  status?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/**
 * Contract for Employee Repository
 */
export interface IStaffMemberRepository {
  getAll(params: StaffMemberListParams): Promise<{
    items: StaffMember[];
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getById(id: string): Promise<StaffMember>;
  create(data: Record<string, unknown>): Promise<string>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
  transfer(id: string, data: TransferEmployeeRequestJson): Promise<void>;
  changeJob(id: string, data: ChangeEmployeeJobRequestJson): Promise<void>;
  changeManager(id: string, data: ChangeEmployeeManagerRequestJson): Promise<void>;
  evaluateProbation(id: string, data: EvaluateProbationRequestJson): Promise<void>;
  terminate(id: string, data: TerminateEmploymentRequestJson): Promise<void>;
  getHistory(id: string): Promise<EmploymentLifecycleChange[]>;
  searchIdentityAccounts(query: string): Promise<IdentityAccountSearchResult[]>;
  getBranchOptions(): Promise<OptionItem[]>;
  getDepartmentOptions(branchId?: string, activeOnly?: boolean): Promise<OptionItem[]>;
  getJobDefinitionOptions(): Promise<OptionItem[]>;
  getJobGradeOptions(): Promise<OptionItem[]>;
  getManagerOptions(query?: string): Promise<OptionItem[]>;
}
