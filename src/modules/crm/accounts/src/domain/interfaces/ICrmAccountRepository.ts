import type {
  CrmAccount,
  CrmAccount360,
  CrmCandidateContactLookup,
  CreateAccountInput,
  UpdateAccountInput,
  AccountsFilterParams,
  PagedAccountsResult,
} from "../models/crm-account.types";

/** Repository port abstracting CRM Account persistence and contact lookup. */
export interface ICrmAccountRepository {
  getAccounts(params?: AccountsFilterParams): Promise<PagedAccountsResult>;
  getAccountById(id: string): Promise<CrmAccount360>;
  lookupCandidateContacts(search?: string, canonicalContactKind?: string): Promise<CrmCandidateContactLookup[]>;
  createAccount(input: CreateAccountInput): Promise<CrmAccount>;
  updateAccount(input: UpdateAccountInput): Promise<CrmAccount>;
}
