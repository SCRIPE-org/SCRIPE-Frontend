/** Account categories are defined by the accounting API contract. */
export type AccountType = 1 | 2 | 3 | 4 | 5;
export type NormalBalance = 1 | 2;

export interface AccountingAccountFilters {
  accountType?: AccountType;
  isActive?: boolean;
  isPostable?: boolean;
  parentAccountId?: string;
  rootsOnly?: boolean;
}

export interface AccountingAccount {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  legalEntityId: string;
  parentAccountId: string | null;
  accountType: AccountType;
  normalBalance: NormalBalance;
  isPostable: boolean;
  isActive: boolean;
  rowVersion: number;
}

export type AccountingAccountInput = Omit<AccountingAccount, "id">;

export interface AccountingAccountPage {
  items: AccountingAccount[];
  totalCount: number;
  page: number;
  pageSize: number;
}
