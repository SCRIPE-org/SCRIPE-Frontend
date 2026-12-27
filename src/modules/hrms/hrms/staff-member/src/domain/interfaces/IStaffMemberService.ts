/**
 * IStaffMemberService Interface
 *
 * Defines the contract for StaffMember API operations.
 * Implemented by StaffMemberService in the data layer.
 */
import type { StaffMemberModel } from "../../data/models/StaffMemberModel";

export interface StaffMemberListResult {
  items: StaffMemberModel[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface OptionItem {
  id: string;
  name: string;
  nameEn?: string | null;
  nameAr?: string | null;
  code?: string | null;
  extra?: string | null;
  isActive?: boolean;
}

/** One operational user or customer account match for the linked account picker. */
export interface IdentityAccountSearchResult {
  /** Encrypted operational user or customer account id — sent as-is to the backend. */
  id: string;
  name: string;
  email: string;
  kind: "user" | "customer_account";
}

import type {
  EmploymentLifecycleChangeJson,
  TransferEmployeeRequestJson,
  ChangeEmployeeJobRequestJson,
  ChangeEmployeeManagerRequestJson,
  EvaluateProbationRequestJson,
  TerminateEmploymentRequestJson,
} from "../../data/models/EmploymentLifecycleModel";

/**
 * Contract for Employee Service
 */
export interface IStaffMemberService {
  getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    homeBranchId?: string;
    primaryDepartmentId?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }): Promise<StaffMemberListResult>;
  getById(id: string): Promise<StaffMemberModel>;
  create(data: Record<string, unknown>): Promise<{ id: string }>;
  update(id: string, data: Record<string, unknown>): Promise<void>;
  delete(id: string): Promise<void>;
  transfer(id: string, data: TransferEmployeeRequestJson): Promise<void>;
  changeJob(id: string, data: ChangeEmployeeJobRequestJson): Promise<void>;
  changeManager(id: string, data: ChangeEmployeeManagerRequestJson): Promise<void>;
  evaluateProbation(id: string, data: EvaluateProbationRequestJson): Promise<void>;
  terminate(id: string, data: TerminateEmploymentRequestJson): Promise<void>;
  getHistory(id: string): Promise<EmploymentLifecycleChangeJson[]>;
  searchIdentityAccounts(query: string): Promise<IdentityAccountSearchResult[]>;
  getBranches(): Promise<OptionItem[]>;
  getDepartments(branchId?: string, activeOnly?: boolean): Promise<OptionItem[]>;
  getJobDefinitions(): Promise<OptionItem[]>;
  getJobGrades(): Promise<OptionItem[]>;
  getManagers(query?: string): Promise<OptionItem[]>;
}
