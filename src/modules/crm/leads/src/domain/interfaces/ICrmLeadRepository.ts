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
} from "../models/crm-lead.types";

/** Repository port abstracting CRM Lead lifecycle persistence and transitions. */
export interface ICrmLeadRepository {
  getLeads(params?: LeadsFilterParams): Promise<PagedLeadsResult>;
  getLeadById(id: string): Promise<CrmLead>;
  createLead(input: CreateLeadInput): Promise<CrmLead>;
  updateLead(input: UpdateLeadInput): Promise<CrmLead>;
  assignOwner?(input: AssignLeadOwnerInput): Promise<CrmLead>;
  claimLead?(id: string, expectedRowVersion?: string): Promise<CrmLead>;
  qualifyLead(input: QualifyLeadInput): Promise<CrmLead>;
  linkContact(input: LinkContactToLeadInput): Promise<CrmLead>;
  convertLead(input: ConvertLeadInput): Promise<ConvertLeadResult>;
  moveLeadStage(input: MoveLeadStageInput): Promise<CrmLead>;
}
