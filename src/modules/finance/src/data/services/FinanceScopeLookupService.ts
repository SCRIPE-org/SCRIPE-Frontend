import type { IApiService } from "@core/interfaces/api.interface";
import type { FinanceContactLookupOption, FinanceScopeOption } from "../../domain/entities/Finance";
import type { IFinanceScopeLookupService } from "../../domain/interfaces/IFinanceScopeLookupService";
import { FINANCE_ENDPOINTS } from "./finance.endpoints";

interface RawScopeRow {
  id?: unknown;
  name?: unknown;
  code?: unknown;
  branchName?: unknown;
  siteName?: unknown;
  departmentName?: unknown;
}

interface RawContactRow {
  id?: unknown;
  displayName?: unknown;
  email?: unknown;
}

function readItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    if (Array.isArray(record.items)) return record.items;
    if (record.data && typeof record.data === "object") {
      const nested = record.data as Record<string, unknown>;
      if (Array.isArray(nested.items)) return nested.items;
      if (Array.isArray(record.data)) return record.data;
    }
  }
  return [];
}

function mapScopeOptions(payload: unknown): FinanceScopeOption[] {
  const results: FinanceScopeOption[] = [];
  for (const row of readItems(payload)) {
    const item = row as RawScopeRow;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    if (!id) continue;
    const rawName = item.name ?? item.departmentName ?? item.branchName ?? item.siteName;
    const name = typeof rawName === "string" && rawName.trim() ? rawName.trim() : id;
    const code = typeof item.code === "string" && item.code.trim() ? item.code.trim() : null;
    results.push({ id, name, code });
  }
  return results;
}

/**
 * Queries OrganizationCore operational scopes (`/branches`, `/sites`, `/departments`)
 * and Contacts (`/contacts`) directly for sovereign Finance filters and invoice issuance.
 */
export class FinanceScopeLookupService implements IFinanceScopeLookupService {
  constructor(
    private readonly orgApi: IApiService,
    private readonly contactApi: IApiService,
  ) {}

  async listBranches(): Promise<FinanceScopeOption[]> {
    const payload = await this.orgApi.get<unknown>(
      `${FINANCE_ENDPOINTS.BRANCHES}?page=1&pageSize=100`,
    );
    return mapScopeOptions(payload);
  }

  async listSites(): Promise<FinanceScopeOption[]> {
    const payload = await this.orgApi.get<unknown>(
      `${FINANCE_ENDPOINTS.SITES}?page=1&pageSize=100`,
    );
    return mapScopeOptions(payload);
  }

  async listDepartments(branchId?: string): Promise<FinanceScopeOption[]> {
    const params = new URLSearchParams({ page: "1", pageSize: "100" });
    if (branchId?.trim()) params.set("branchId", branchId.trim());
    const payload = await this.orgApi.get<unknown>(
      `${FINANCE_ENDPOINTS.DEPARTMENTS}?${params.toString()}`,
    );
    return mapScopeOptions(payload);
  }

  async searchContacts(search?: string): Promise<FinanceContactLookupOption[]> {
    const params = new URLSearchParams({ page: "1", pageSize: "20" });
    if (search?.trim()) params.set("search", search.trim());
    const payload = await this.contactApi.get<unknown>(
      `${FINANCE_ENDPOINTS.CONTACTS}?${params.toString()}`,
    );
    const out: FinanceContactLookupOption[] = [];
    for (const row of readItems(payload)) {
      const contact = row as RawContactRow;
      const id = typeof contact.id === "string" ? contact.id.trim() : "";
      if (!id) continue;
      const displayName =
        typeof contact.displayName === "string" && contact.displayName.trim()
          ? contact.displayName.trim()
          : id;
      const email =
        typeof contact.email === "string" && contact.email.trim() ? contact.email.trim() : null;
      out.push({ id, displayName, email });
    }
    return out;
  }
}
