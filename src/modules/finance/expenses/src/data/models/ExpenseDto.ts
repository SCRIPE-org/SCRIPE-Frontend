import type {
  ExpenseCategory,
  ExpenseDetail,
  ExpenseReports,
  ExpenseSummary,
} from "../../domain/entities/Expense";

export interface ExpenseCategoryPageDto {
  items: ExpenseCategory[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export interface ExpensePageDto {
  items: ExpenseSummary[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
}

export type ExpenseCategoryDto = ExpenseCategory;
export type ExpenseDetailDto = ExpenseDetail;
export type ExpenseReportsDto = ExpenseReports;
