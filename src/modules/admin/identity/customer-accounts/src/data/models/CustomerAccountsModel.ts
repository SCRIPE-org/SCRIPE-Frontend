/**
 * CustomerAccounts Data Models
 *
 * Raw DTO types matching backend response shapes exactly.
 * These are used only in the data layer — never in presentation.
 */

/** Matches backend CustomerAccountListResponse */
export interface CustomerAccountsListModel {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  isActive: boolean;
}

/** Matches backend CustomerAccountResponse (full detail) */
export interface CustomerAccountsDetailModel {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  middleName: string | null;
  email: string | null;
  isEmailVerified: boolean;
  phoneNumber: string | null;
  isPhoneVerified: boolean;
  birthDate: string | null;
  gender: number | null;
  imageUrl: string | null;
  country: string | null;
  government: string | null;
  city: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

/** Matches backend UpdateCustomerAccountRequest */
export interface UpdateCustomerAccountModel {
  firstName?: string | null;
  lastName?: string | null;
  middleName?: string | null;
  birthDate?: string | null;
  gender?: number | null;
  country?: string | null;
  government?: string | null;
  city?: string | null;
  notes?: string | null;
}
