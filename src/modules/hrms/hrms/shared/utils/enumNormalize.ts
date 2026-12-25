/**
 * Normalizes backend enum values that may arrive as either strings (JsonStringEnumConverter)
 * or numeric integers (legacy/test payloads) into canonical numeric codes.
 */
export function resolveEnumCode(
  value: unknown,
  stringMap: Record<string, number>,
  fallback = -1,
): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
    if (trimmed in stringMap) return stringMap[trimmed];
    const lower = trimmed.toLowerCase();
    for (const [k, v] of Object.entries(stringMap)) {
      if (k.toLowerCase() === lower) return v;
    }
  }
  return fallback;
}

export const PROJECT_STATUS_MAP: Record<string, number> = {
  Planned: 0,
  Active: 1,
  OnHold: 2,
  Completed: 3,
  Archived: 4,
};

export const SITE_STATUS_MAP: Record<string, number> = {
  Active: 1,
  Suspended: 2,
  Completed: 3,
  Archived: 4,
};

export const DAILY_WAGE_STATUS_MAP: Record<string, number> = {
  Draft: 0,
  Submitted: 1,
  Approved: 2,
  Rejected: 3,
  PaidInPayroll: 4,
};

export const COST_BATCH_STATUS_MAP: Record<string, number> = {
  Draft: 0,
  Finalized: 1,
};

export const ALLOCATION_BASIS_MAP: Record<string, number> = {
  DailyWageSheets: 1,
  AttendanceBySite: 2,
  ProjectAssignmentSplit: 3,
  ManualOverride: 4,
  UnallocatedOverhead: 5,
};

export const ADVANCE_STATUS_MAP: Record<string, number> = {
  Draft: 0,
  Submitted: 1,
  Approved: 2,
  Rejected: 3,
  Disbursed: 4,
  Repaying: 5,
  Settled: 6,
  Cancelled: 7,
};

export const PENALTY_STATUS_MAP: Record<string, number> = {
  Draft: 0,
  Submitted: 1,
  Approved: 2,
  Rejected: 3,
  AppliedInPayroll: 4,
  Waived: 5,
};

export const CUSTODY_STATUS_MAP: Record<string, number> = {
  Issued: 0,
  Returned: 1,
  Damaged: 2,
  Lost: 3,
  WrittenOff: 4,
};

export const PAYMENT_CHANNEL_MAP: Record<string, number> = {
  BankTransfer: 1,
  Cash: 2,
  MobileWallet: 3,
};

export const BANK_FILE_FORMAT_MAP: Record<string, number> = {
  GenericCsv: 1,
  GenericXlsx: 2,
};

export const BANK_BATCH_STATUS_MAP: Record<string, number> = {
  Generated: 1,
  Downloaded: 2,
  Voided: 3,
};

export const BANK_ITEM_STATUS_MAP: Record<string, number> = {
  Eligible: 1,
  MissingBankInfo: 2,
  InvalidIban: 3,
  ZeroNetPayable: 4,
};

export const EGYPTIAN_OT_CATEGORY_MAP: Record<string, number> = {
  None: 0,
  Daytime: 1,
  Nighttime: 2,
  WeeklyRestDay: 3,
  PublicHoliday: 4,
};

export const EOSB_REASON_MAP: Record<string, number> = {
  Resignation: 1,
  EmployerTermination: 2,
  ContractExpiry: 3,
  Retirement: 4,
  MutualAgreement: 5,
};

export const EOSB_STATUS_MAP: Record<string, number> = {
  Draft: 0,
  PendingClearance: 1,
  Approved: 2,
  Finalized: 3,
  Cancelled: 4,
};

export const MUSTER_STATE_MAP: Record<string, number> = {
  Present: 1,
  HalfDay: 2,
  Absent: 3,
};
