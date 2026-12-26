/**
 * Contact Service
 *
 * Handles all API calls for Contact.
 * Returns Models (DTOs) - Repository uses Mapper to convert to Entities.
 */
import type { IApiService } from "@core/interfaces/api.interface";
import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { CONTACT_ENDPOINTS } from "./contact.endpoints";
import {
  ContactModel,
  type ContactJson,
  type ContactListResponseJson,
  type ContactProfileResponseJson,
  type ContactLookupPagedResponseJson,
} from "../models/ContactModel";
import type { IContactService, ContactListResult } from "../../domain/interfaces/IContactService";

/**
 * Service implementation for Contact operations
 */
export class ContactService implements IContactService {
  constructor(private readonly api: IApiService) {}

  async getAll(params: {
    page: number;
    pageSize: number;
    search?: string;
    type?: string;
    sortBy?: string;
  }): Promise<ContactListResult> {
    const url = buildUrl(CONTACT_ENDPOINTS.LIST, {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      type: params.type && params.type !== "all" ? params.type : undefined,
      sortBy: params.sortBy,
    });

    const response = await this.api.get<ContactListResponseJson>(url);

    return {
      items: response.items.map((json) => ContactModel.fromJson(json)),
      totalCount: response.totalCount,
      page: response.pageNumber,
      pageSize: response.pageSize,
      totalPages: response.totalPages,
      hasNextPage: response.hasNextPage,
      hasPreviousPage: response.hasPreviousPage,
    };
  }

  async getById(id: string): Promise<ContactModel> {
    const json = await this.api.get<ContactJson>(CONTACT_ENDPOINTS.BY_ID(id));
    return ContactModel.fromJson(json);
  }

  async getProfile(id: string): Promise<ContactProfileResponseJson | null> {
    try {
      return await this.api.get<ContactProfileResponseJson>(CONTACT_ENDPOINTS.PROFILE(id));
    } catch {
      return null;
    }
  }

  async createPerson(
    data: {
      fullName: string;
      displayName?: string | null;
      givenName?: string | null;
      middleNames?: string | null;
      familyName?: string | null;
      dateOfBirth?: string | null;
      isMinor?: boolean;
    },
    idempotencyKey?: string,
  ): Promise<{ id: string }> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers["Idempotency-Key"] = idempotencyKey;
    }
    return this.api.post<{ id: string }>(
      CONTACT_ENDPOINTS.PEOPLE,
      data,
      undefined,
      Object.keys(headers).length > 0 ? { headers } : undefined,
    );
  }

  async createOrganization(
    data: { legalName: string; displayName?: string; taxId?: string | null },
    idempotencyKey?: string,
  ): Promise<{ id: string }> {
    const headers: Record<string, string> = {};
    if (idempotencyKey) {
      headers["Idempotency-Key"] = idempotencyKey;
    }
    return this.api.post<{ id: string }>(
      CONTACT_ENDPOINTS.ORGANIZATIONS,
      data,
      undefined,
      Object.keys(headers).length > 0 ? { headers } : undefined,
    );
  }

  async lookupPeople(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<ContactLookupPagedResponseJson> {
    const url = buildUrl(CONTACT_ENDPOINTS.PEOPLE_LOOKUP, {
      page: params.page,
      pageSize: Math.min(params.pageSize, 100),
      search: params.search?.slice(0, 300),
    });
    return this.api.get<ContactLookupPagedResponseJson>(url);
  }

  async lookupOrganizations(params: {
    page: number;
    pageSize: number;
    search?: string;
  }): Promise<ContactLookupPagedResponseJson> {
    const url = buildUrl(CONTACT_ENDPOINTS.ORGANIZATIONS_LOOKUP, {
      page: params.page,
      pageSize: Math.min(params.pageSize, 100),
      search: params.search?.slice(0, 300),
    });
    return this.api.get<ContactLookupPagedResponseJson>(url);
  }

  async update(id: string, data: Record<string, unknown>): Promise<void> {
    await this.api.put(CONTACT_ENDPOINTS.UPDATE(id), data);
  }

  async updatePerson(
    id: string,
    data: {
      fullName: string;
      displayName?: string | null;
      givenName?: string | null;
      middleNames?: string | null;
      familyName?: string | null;
      dateOfBirth?: string | null;
      isMinor?: boolean | null;
      rowVersion?: string | null;
    },
  ): Promise<void> {
    await this.api.put(CONTACT_ENDPOINTS.PERSON_UPDATE(id), data);
  }

  async updateOrganization(
    id: string,
    data: {
      legalName: string;
      displayName?: string | null;
      taxId?: string | null;
      rowVersion?: string | null;
    },
  ): Promise<void> {
    await this.api.put(CONTACT_ENDPOINTS.ORGANIZATION_UPDATE(id), data);
  }

  async delete(id: string): Promise<void> {
    await this.api.delete(CONTACT_ENDPOINTS.DELETE(id));
  }
}
