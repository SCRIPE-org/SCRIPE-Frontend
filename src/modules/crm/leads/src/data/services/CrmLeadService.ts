import { buildUrl } from "@/core/config/api-endpoints/_shared";
import { stripHtmlTags } from "@core/common/sanitize";
import type { IApiService } from "@/core/interfaces/api.interface";
import type { ICrmLeadService } from "../../domain/interfaces/ICrmLeadService";
import type {
  CrmLead,
  CreateLeadInput,
  UpdateLeadInput,
  AssignLeadOwnerInput,
  QualifyLeadInput,
  LinkContactToLeadInput,
  ConvertLeadInput,
  ConvertLeadResult,
  MoveLeadStageInput,
  LeadsFilterParams,
  PagedLeadsResult,
} from "../../domain/models/crm-lead.types";
import { CRM_LEAD_ENDPOINTS } from "./crm-lead.endpoints";
import { normalizeCrmLeadDto, type LeadApiSuccessResponse } from "./crmLeadServiceHelpers";

/** HTTP API client service for CRM Lead queries, qualification, contact linking, and conversion. */
export class CrmLeadService implements ICrmLeadService {
  constructor(private readonly api: IApiService) {}

  private withIdempotency(prefix: string, explicitKey?: string) {
    const idempotencyKey =
      explicitKey || `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    return {
      idempotencyKey,
      headers: { "Idempotency-Key": idempotencyKey, "X-Idempotency-Key": idempotencyKey },
    };
  }

  private unwrap<T>(response: LeadApiSuccessResponse<T> | T): T {
    return response && typeof response === "object" && "data" in response && response.data
      ? response.data
      : (response as T);
  }

  /** Fetches paginated CRM Leads matching the specified search, status, and sort filters. */
  async getLeads(params?: LeadsFilterParams): Promise<PagedLeadsResult> {
    const cleanSearch = stripHtmlTags(params?.search ?? "").trim();
    const url = buildUrl(CRM_LEAD_ENDPOINTS.LEADS, {
      page: params?.page ?? 1,
      pageSize: params?.pageSize ?? 20,
      search: cleanSearch || undefined,
      status: params?.status || undefined,
      scope: params?.scope && params.scope !== "all" ? params.scope : undefined,
      ownerUserId: params?.ownerUserId || undefined,
      ownerTeamId: params?.ownerTeamId || undefined,
      sortBy: params?.sortBy || undefined,
      sortDirection: params?.sortBy ? params?.sortDirection || "asc" : undefined,
    });

    const response = await this.api.get<
      LeadApiSuccessResponse<PagedLeadsResult> | PagedLeadsResult
    >(url);
    const resData = this.unwrap(response);
    return { ...resData, items: (resData.items || []).map(normalizeCrmLeadDto) };
  }

  /** Fetches a single CRM Lead record by ID. */
  async getLeadById(id: string): Promise<CrmLead> {
    const response = await this.api.get<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.LEAD_BY_ID(id),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Sanitizes text fields and sends an idempotent POST request to create a CRM Lead. */
  async createLead(input: CreateLeadInput): Promise<CrmLead> {
    const { idempotencyKey, ...rawPayload } = input;
    const payload = {
      ...rawPayload,
      title: rawPayload.title ? stripHtmlTags(rawPayload.title).trim() : rawPayload.title,
      firstName: rawPayload.firstName
        ? stripHtmlTags(rawPayload.firstName).trim()
        : rawPayload.firstName,
      lastName: rawPayload.lastName
        ? stripHtmlTags(rawPayload.lastName).trim()
        : rawPayload.lastName,
      companyName: rawPayload.companyName
        ? stripHtmlTags(rawPayload.companyName).trim()
        : rawPayload.companyName,
    };
    const response = await this.api.post<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.LEADS,
      payload,
      undefined,
      this.withIdempotency("crm-lead", idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Sends an idempotent PUT request to update a CRM Lead with optimistic concurrency. */
  async updateLead(input: UpdateLeadInput): Promise<CrmLead> {
    const { leadId, ...payload } = input;
    const response = await this.api.put<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.LEAD_BY_ID(leadId),
      { ...payload, expectedRowVersion: input.expectedRowVersion ?? "" },
      undefined,
      this.withIdempotency("crm-lead-upd", input.idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Submits a qualification or disqualification decision for a CRM Lead. */
  async qualifyLead(input: QualifyLeadInput): Promise<CrmLead> {
    const payload = {
      decision: input.decision,
      disqualificationReasonCode: input.disqualificationReasonCode,
      disqualificationReason: input.disqualificationReason,
      qualificationNotes: input.qualificationNotes,
      expectedRowVersion: input.expectedRowVersion ?? "",
    };
    const response = await this.api.post<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.QUALIFY(input.leadId),
      payload,
      undefined,
      this.withIdempotency("crm-qualify", input.idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Links Contacts organization/person and Account records to a CRM Lead. */
  async linkContact(input: LinkContactToLeadInput): Promise<CrmLead> {
    const payload = {
      organizationContactId: input.organizationContactId,
      personContactId: input.personContactId,
      accountId: input.accountId,
      createMissingContacts: input.createMissingContacts ?? true,
      expectedRowVersion: input.expectedRowVersion ?? "",
    };
    const response = await this.api.post<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.LINK_CONTACT(input.leadId),
      payload,
      undefined,
      this.withIdempotency("crm-link", input.idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Converts a qualified CRM Lead into a commercial Opportunity on the backend. */
  async convertLead(input: ConvertLeadInput): Promise<ConvertLeadResult> {
    const payload = {
      opportunityTitle: input.opportunityTitle,
      estimatedAmount: input.estimatedAmount,
      currencyCode: input.currencyCode ?? "SAR",
      targetStageKey: input.targetStageKey,
      targetCloseDate: input.targetCloseDate,
      dealKind: input.dealKind ?? "NewBusiness",
      directCreateRationale: input.directCreateRationale,
      expectedRowVersion: input.expectedRowVersion ?? "",
    };
    const response = await this.api.post<
      LeadApiSuccessResponse<ConvertLeadResult> | ConvertLeadResult
    >(
      CRM_LEAD_ENDPOINTS.CONVERT(input.leadId),
      payload,
      undefined,
      this.withIdempotency("crm-convert", input.idempotencyKey),
    );
    return this.unwrap(response);
  }

  /** Moves a CRM Lead to a target workflow stage along with exit-gate payload fields. */
  async moveLeadStage(input: MoveLeadStageInput): Promise<CrmLead> {
    const payload = {
      targetStageKey: input.targetStageKey,
      transitionId: input.transitionId,
      reason: input.reason || input.reopenReason,
      auditNote: input.auditNote,
      qualificationNotes: input.qualificationNotes,
      closeNotes: input.closeNotes,
      disqualificationReasonCode: input.disqualificationReasonCode,
      expectedRowVersion: input.expectedRowVersion ?? "",
      customFields: input.customFields,
      canonicalContactId: input.canonicalContactId,
      accountId: input.accountId,
      contactId: input.contactId,
      ownerUserId: input.ownerUserId,
      leadPhoneOrEmail: input.leadPhoneOrEmail,
      leadSourceChannel: input.leadSourceChannel,
      leadBantNotes: input.leadBantNotes,
      estimatedValue: input.estimatedValue,
      currency: input.currency,
      convertDealTitle: input.convertDealTitle,
      targetDealPipelineId: input.targetDealPipelineId,
      dealKind: input.dealKind,
      reopenReason: input.reopenReason,
      nextStepSummary: input.nextStepSummary,
    };
    const response = await this.api.post<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.MOVE_STAGE(input.leadId),
      payload,
      undefined,
      this.withIdempotency("crm-lead-stage", input.idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Assigns an owner user and optional team to a CRM Lead via PUT. */
  async assignOwner(input: AssignLeadOwnerInput): Promise<CrmLead> {
    const payload = {
      ownerUserId: input.ownerUserId,
      ownerTeamId: input.ownerTeamId,
      assignmentReason: input.assignmentReason,
      expectedRowVersion: input.expectedRowVersion ?? "",
    };
    const response = await this.api.put<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      CRM_LEAD_ENDPOINTS.ASSIGN_OWNER(input.leadId),
      payload,
      undefined,
      this.withIdempotency("crm-lead-assign", input.idempotencyKey),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }

  /** Claims an unassigned CRM Lead for the current operator (1-click intake triage). */
  async claimLead(id: string, expectedRowVersion?: string): Promise<CrmLead> {
    const url = buildUrl(CRM_LEAD_ENDPOINTS.CLAIM(id), {
      expectedRowVersion: expectedRowVersion || undefined,
    });
    const response = await this.api.post<LeadApiSuccessResponse<CrmLead> | CrmLead>(
      url,
      {},
      undefined,
      this.withIdempotency("crm-lead-claim"),
    );
    return normalizeCrmLeadDto(this.unwrap(response));
  }
}
