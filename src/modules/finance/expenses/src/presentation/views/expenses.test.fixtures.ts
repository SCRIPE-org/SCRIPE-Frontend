import type { ExpenseReports } from "../../domain/entities/Expense";

export const EXPENSES_MOCK_DATA: ExpenseReports = {
  currencyCode: "EGP",
  totalCount: 2,
  approvedCount: 0,
  pendingApprovalCount: 0,
  postedCount: 2,
  paidCount: 1,
  outstandingCount: 1,
  totalAmount: 7280,
  approvedAmount: 0,
  pendingApprovalAmount: 0,
  postedAmount: 7280,
  paidAmount: 5000,
  outstandingAmount: 2280,
  byCategory: [
    {
      key: "cat-1",
      labelEn: "Office Expenses",
      labelAr: "مصروفات مكتبية",
      count: 2,
      totalAmount: 7280,
      postedAmount: 7280,
      paidAmount: 5000,
      outstandingAmount: 2280,
    },
  ],
  byBranch: [],
  byDepartment: [],
  byLegalEntity: [],
  monthly: [
    {
      monthKey: "2026-03",
      count: 2,
      totalAmount: 7280,
      paidAmount: 5000,
      outstandingAmount: 2280,
    },
  ],
};
