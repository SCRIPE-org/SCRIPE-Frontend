/**
 * StaffMember Service
 *
 * Handles all API calls for StaffMember.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import {
  StaffMemberModel,
  type StaffMemberJson,
  type StaffMemberListResponseJson,
} from "../models/StaffMemberModel";
import type {
  EmploymentLifecycleChangeJson,
  TransferEmployeeRequestJson,
  ChangeEmployeeJobRequestJson,
  ChangeEmployeeManagerRequestJson,
  EvaluateProbationRequestJson,
  TerminateEmploymentRequestJson,
} from "../models/EmploymentLifecycleModel";
import type {
  IStaffMemberService,
  StaffMemberListResult,
  IdentityAccountSearchResult,
  OptionItem,
} from "../../domain/interfaces/IStaffMemberService";
import { STAFF_MEMBER_ENDPOINTS } from "./staff-member.endpoints";

/** Shape shared by the Users and Customer Accounts list DTOs — enough to build a display label. */
interface IdentityDirectoryEntryJson {
  id: string;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

interface GenericLookupResponse {
  items: Array<{
    id: string;
    name?: string;
    nameEn?: string | null;
    nameAr?: string | null;
    title?: string;
    label?: string;
    code?: string | null;
    isActive?: boolean | null;
  }>;
}

/**
 * Service implementation for StaffMember API calls
 */
export class StaffMemberService implements IStaffMemberService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    homeBranchId?: string;
    primaryDepartmentId?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
  }): Promise<StaffMemberListResult> {
    const url = buildUrl(STAFF_MEMBER_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      homeBranchId: params.homeBranchId,
      primaryDepartmentId: params.primaryDepartmentId,
      status: params.status,
      sortBy: params.sortBy,
      sortDirection: params.sortDirection,
    });

    const response = await this.api.get<StaffMemberListResponseJson>(url);

    return {
      items: (response.items || []).map((json) => StaffMemberModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<StaffMemberModel> {
    const json = await this.api.get<StaffMemberJson>(STAFF_MEMBER_ENDPOINTS.BY_ID(id));
    return StaffMemberModel.fromJson(json);
  }

  async create(data: Record<string, unknown>): Promise<{ id: string }> {
    return this.api.post<{ id: string }>(STAFF_MEMBER_ENDPOINTS.CREATE, data);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(STAFF_MEMBER_ENDPOINTS.UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(STAFF_MEMBER_ENDPOINTS.DELETE(id));
  }

  async getBranches(): Promise<OptionItem[]> {
    try {
      const res = await this.api.get<GenericLookupResponse>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.BRANCHES, { page: 1, pageSize: 100 }),
      );
      return (res.items || []).map((b) => ({
        id: b.id,
        name: b.name || "Unnamed Branch",
        code: b.code,
      }));
    } catch {
      return [];
    }
  }

  async getDepartments(branchId?: string, activeOnly: boolean = true): Promise<OptionItem[]> {
    try {
      const res = await this.api.get<GenericLookupResponse>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.DEPARTMENTS, {
          page: 1,
          pageSize: 100,
          branchId: branchId || undefined,
          isActive: activeOnly ? true : undefined,
        }),
      );
      return (res.items || []).map((d) => {
        const fallbackName = d.name || d.nameEn || d.nameAr || "Unnamed Department";
        return {
          id: d.id,
          name: fallbackName,
          nameEn: d.nameEn ?? d.name ?? null,
          nameAr: d.nameAr ?? null,
          code: d.code ?? null,
          isActive: d.isActive ?? true,
        };
      });
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 401 || status === 403) {
        throw err;
      }
      return [];
    }
  }

  async getJobDefinitions(): Promise<OptionItem[]> {
    try {
      const res = await this.api.get<GenericLookupResponse>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.JOB_DEFINITIONS, {
          page: 1,
          pageSize: 100,
          isActive: true,
        }),
      );
      return (res.items || []).map((j) => ({
        id: j.id,
        name: j.title || j.name || "Unnamed Position",
        code: j.code,
      }));
    } catch {
      return [];
    }
  }

  async getJobGrades(): Promise<OptionItem[]> {
    try {
      const res = await this.api.get<GenericLookupResponse>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.JOB_GRADES, { page: 1, pageSize: 100, isActive: true }),
      );
      return (res.items || []).map((g) => ({
        id: g.id,
        name: g.label || g.name || "Unnamed Grade",
        code: g.code,
      }));
    } catch {
      return [];
    }
  }

  async getManagers(query?: string): Promise<OptionItem[]> {
    try {
      const res = await this.api.get<StaffMemberListResponseJson>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.LIST, {
          page: 1,
          pageSize: 50,
          search: query,
          status: "Active",
        }),
      );
      return (res.items || []).map((m) => ({
        id: m.id,
        name: `${m.firstName} ${m.lastName}`.trim(),
        code: m.employeeCode,
        extra: m.jobTitle ?? undefined,
      }));
    } catch {
      return [];
    }
  }

  async searchIdentityAccounts(query: string): Promise<IdentityAccountSearchResult[]> {
    if (!query || query.trim().length < 2) return [];

    const toDisplayName = (entry: IdentityDirectoryEntryJson): string => {
      const name = `${entry.firstName ?? ""} ${entry.lastName ?? ""}`.trim();
      return name || entry.username;
    };

    const [usersResult, customerAccountsResult] = await Promise.allSettled([
      this.api.get<{ items: IdentityDirectoryEntryJson[] }>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.USERS_SEARCH, { search: query, page: 1, pageSize: 10 }),
      ),
      this.api.get<{ items: IdentityDirectoryEntryJson[] }>(
        buildUrl(STAFF_MEMBER_ENDPOINTS.CUSTOMER_ACCOUNTS_SEARCH, {
          search: query,
          page: 1,
          pageSize: 10,
        }),
      ),
    ]);

    const users: IdentityAccountSearchResult[] =
      usersResult.status === "fulfilled"
        ? (usersResult.value.items ?? []).map((a) => ({
            id: a.id,
            name: toDisplayName(a),
            email: a.email ?? "",
            kind: "user" as const,
          }))
        : [];

    const customerAccounts: IdentityAccountSearchResult[] =
      customerAccountsResult.status === "fulfilled"
        ? (customerAccountsResult.value.items ?? []).map((u) => ({
            id: u.id,
            name: toDisplayName(u),
            email: u.email ?? "",
            kind: "customer_account" as const,
          }))
        : [];

    return [...users, ...customerAccounts];
  }

  async transfer(id: string, data: TransferEmployeeRequestJson): Promise<void> {
    await this.api.post<void>(STAFF_MEMBER_ENDPOINTS.TRANSFER(id), data);
  }

  async changeJob(id: string, data: ChangeEmployeeJobRequestJson): Promise<void> {
    await this.api.post<void>(STAFF_MEMBER_ENDPOINTS.CHANGE_JOB(id), data);
  }

  async changeManager(id: string, data: ChangeEmployeeManagerRequestJson): Promise<void> {
    await this.api.post<void>(STAFF_MEMBER_ENDPOINTS.CHANGE_MANAGER(id), data);
  }

  async evaluateProbation(id: string, data: EvaluateProbationRequestJson): Promise<void> {
    await this.api.post<void>(STAFF_MEMBER_ENDPOINTS.EVALUATE_PROBATION(id), data);
  }

  async terminate(id: string, data: TerminateEmploymentRequestJson): Promise<void> {
    await this.api.post<void>(STAFF_MEMBER_ENDPOINTS.TERMINATE(id), data);
  }

  async getHistory(id: string): Promise<EmploymentLifecycleChangeJson[]> {
    const res = await this.api.get<
      EmploymentLifecycleChangeJson[] | { items: EmploymentLifecycleChangeJson[] }
    >(STAFF_MEMBER_ENDPOINTS.HISTORY(id));
    if (Array.isArray(res)) return res;
    return (res as { items: EmploymentLifecycleChangeJson[] })?.items ?? [];
  }
}
