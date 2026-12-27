import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import type {
  CatalogContactLookupOption,
  CatalogScopeOption,
} from "../../domain/entities/CatalogPricing";
import type { ICatalogScopeLookupService } from "../../domain/interfaces/ICatalogScopeLookupService";
import { CATALOG_PRICING_ENDPOINTS } from "./catalog-pricing.endpoints";

interface BranchItemJson {
  id: string;
  name?: string | null;
  nameEn?: string | null;
  code?: string | null;
}

interface SiteItemJson {
  id: string;
  name: string;
}

interface DepartmentItemJson {
  id: string;
  name?: string | null;
  nameEn?: string | null;
  code?: string | null;
  branchId?: string | null;
}

interface ContactItemJson {
  id: string;
  displayName?: string | null;
  legalNameEn?: string | null;
  name?: string | null;
  contactKind?: string | null;
  type?: string | null;
  email?: string | null;
  primaryEmail?: string | null;
  phone?: string | null;
  primaryPhone?: string | null;
}

interface ItemsEnvelope<T> {
  items?: T[];
}

/**
 * Read-only lookup adapter for OrganizationCore scope selectors (Branch, Site, Department)
 * and Contacts customer search in standalone CatalogPricing flows.
 */
export class CatalogScopeLookupService implements ICatalogScopeLookupService {
  constructor(
    private readonly organizationCoreApi: IApiService,
    private readonly contactsApi: IApiService,
  ) {}

  async listBranches(): Promise<CatalogScopeOption[]> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.ORGANIZATION_BRANCHES, {
      page: 1,
      pageSize: 100,
    });
    const response = await this.organizationCoreApi.get<ItemsEnvelope<BranchItemJson>>(url);
    return (response?.items ?? []).map((item) => ({
      id: item.id,
      name: item.name ?? item.nameEn ?? item.id,
      code: item.code ?? null,
    }));
  }

  async listSites(): Promise<CatalogScopeOption[]> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.ORGANIZATION_SITES, { page: 1, pageSize: 100 });
    const response = await this.organizationCoreApi.get<ItemsEnvelope<SiteItemJson>>(url);
    return (response?.items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
    }));
  }

  async listDepartments(branchId?: string): Promise<CatalogScopeOption[]> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.ORGANIZATION_DEPARTMENTS, {
      page: 1,
      pageSize: 100,
      branchId: branchId?.trim() || undefined,
      isActive: true,
    });
    const response = await this.organizationCoreApi.get<ItemsEnvelope<DepartmentItemJson>>(url);
    return (response?.items ?? []).map((item) => ({
      id: item.id,
      name: item.name ?? item.nameEn ?? item.id,
      code: item.code ?? null,
      branchId: item.branchId ?? null,
    }));
  }

  async searchContacts(query: string): Promise<CatalogContactLookupOption[]> {
    const url = buildUrl(CATALOG_PRICING_ENDPOINTS.CONTACTS, {
      page: 1,
      pageSize: 20,
      search: query.trim() || undefined,
    });
    const response = await this.contactsApi.get<ItemsEnvelope<ContactItemJson> | ContactItemJson[]>(
      url,
    );
    const items = Array.isArray(response) ? response : (response?.items ?? []);
    return items.map((item) => ({
      id: item.id,
      displayName: item.displayName ?? item.legalNameEn ?? item.name ?? item.id,
      contactKind: item.contactKind ?? item.type ?? null,
      email: item.email ?? item.primaryEmail ?? null,
      phone: item.phone ?? item.primaryPhone ?? null,
    }));
  }
}
