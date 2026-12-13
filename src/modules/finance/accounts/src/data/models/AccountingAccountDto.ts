import type { AccountType, NormalBalance } from "../../domain/entities/AccountingAccount";

export interface AccountingAccountDto {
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

export interface AccountingAccountPageDto {
  items: AccountingAccountDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}
