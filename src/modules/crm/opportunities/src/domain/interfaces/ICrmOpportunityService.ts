import type {
  CrmOpportunity,
  OpportunityDetailResult,
  CreateOpportunityInput,
  UpdateOpportunityInput,
  AssignOpportunityOwnerInput,
  MoveOpportunityStageInput,
  CloseOpportunityInput,
  ReopenOpportunityInput,
  OpportunitiesFilterParams,
  PagedOpportunitiesResult,
  DealContactRole,
  AddDealContactRoleInput,
  CrmOpportunityApprovalDecision,
  RecordOpportunityApprovalInput,
} from "../entities/OpportunityEntity";

/**
 * Domain service contract for CRM Opportunity business operations and orchestrations.
 */
export interface ICrmOpportunityService {
  getOpportunities(params?: OpportunitiesFilterParams): Promise<PagedOpportunitiesResult>;
  getOpportunityById(id: string): Promise<OpportunityDetailResult>;
  createOpportunity(input: CreateOpportunityInput): Promise<CrmOpportunity>;
  updateOpportunity(input: UpdateOpportunityInput): Promise<CrmOpportunity>;
  assignOwner(input: AssignOpportunityOwnerInput): Promise<CrmOpportunity>;
  moveStage(input: MoveOpportunityStageInput): Promise<CrmOpportunity>;
  closeOpportunity(input: CloseOpportunityInput): Promise<CrmOpportunity>;
  reopenOpportunity(input: ReopenOpportunityInput): Promise<CrmOpportunity>;
  getContactRoles?(opportunityId: string): Promise<DealContactRole[]>;
  addContactRole?(input: AddDealContactRoleInput): Promise<DealContactRole>;
  removeContactRole?(opportunityId: string, roleId: string): Promise<boolean>;
  getApprovals?(opportunityId: string): Promise<CrmOpportunityApprovalDecision[]>;
  recordApproval?(input: RecordOpportunityApprovalInput): Promise<CrmOpportunityApprovalDecision>;
}
