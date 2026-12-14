import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActiveTenantIdSafe } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { getFinanceContainer } from "../../../../di";
import { FINANCE_PERMISSIONS } from "../../../../permission-constants";
import type {
  ExpenseCategoryInput,
  ExpenseFilters,
  ExpenseInput,
} from "../../domain/entities/Expense";

export function useExpenseWorkspaceState(initialLegalEntityId?: string) {
  const tenant = useActiveTenantIdSafe() ?? "no-tenant";
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const canViewLegal = usePermission(SYSTEM_PERMISSIONS.LEGAL_ENTITY_VIEW);
  const canViewAccounts = usePermission(FINANCE_PERMISSIONS.ACCOUNTS_VIEW);
  const canViewPeriods = usePermission(FINANCE_PERMISSIONS.PERIODS_VIEW);

  const [selectedLegalEntityId, setSelectedLegalEntityId] = useState(initialLegalEntityId ?? "");
  const container = getFinanceContainer();

  const legalEntitiesQuery = useQuery({
    queryKey: ["finance", "expenses", "legal-entities", tenant],
    queryFn: () => container.expenseRepository.listLegalEntities(1),
    enabled: canViewExpenses && canViewLegal,
    staleTime: 60_000,
  });

  const resolvedLegalEntityId = useMemo(() => {
    if (selectedLegalEntityId) return selectedLegalEntityId;
    return legalEntitiesQuery.data?.items?.[0]?.id ?? "";
  }, [selectedLegalEntityId, legalEntitiesQuery.data]);

  const branchesQuery = useQuery({
    queryKey: ["finance", "expenses", "branches", tenant],
    queryFn: () => container.expenseRepository.listBranches(1),
    enabled: canViewExpenses,
    staleTime: 60_000,
  });

  const departmentsQuery = useQuery({
    queryKey: ["finance", "expenses", "departments", tenant],
    queryFn: () => container.expenseRepository.listDepartments(1),
    enabled: canViewExpenses,
    staleTime: 60_000,
  });

  const categoriesOptionsQuery = useQuery({
    queryKey: ["finance", "expenses", "category-options", tenant, resolvedLegalEntityId],
    queryFn: () => container.expenseRepository.listCategories(resolvedLegalEntityId, 1, 200),
    enabled: canViewExpenses && Boolean(resolvedLegalEntityId),
    staleTime: 60_000,
  });

  const accountsQuery = useQuery({
    queryKey: ["finance", "expenses", "accounts", tenant, resolvedLegalEntityId],
    queryFn: () =>
      container.accountingAccountRepository.list(resolvedLegalEntityId, 1, 200, undefined, {
        isActive: true,
        isPostable: true,
      }),
    enabled: canViewExpenses && canViewAccounts && Boolean(resolvedLegalEntityId),
    staleTime: 60_000,
  });

  const periodsQuery = useQuery({
    queryKey: ["finance", "expenses", "periods", tenant, resolvedLegalEntityId],
    queryFn: () =>
      container.accountingPeriodRepository.list(resolvedLegalEntityId, 1, 100),
    enabled: canViewExpenses && canViewPeriods && Boolean(resolvedLegalEntityId),
    staleTime: 60_000,
  });

  return {
    tenant,
    canViewExpenses,
    canViewLegal,
    legalEntities: legalEntitiesQuery.data?.items ?? [],
    isLoadingLegal: legalEntitiesQuery.isLoading,
    legalEntityId: resolvedLegalEntityId,
    setLegalEntityId: setSelectedLegalEntityId,
    branches: branchesQuery.data ?? [],
    departments: departmentsQuery.data ?? [],
    categories: categoriesOptionsQuery.data?.items ?? [],
    accounts: accountsQuery.data?.items ?? [],
    periods: periodsQuery.data?.items ?? [],
  };
}

export function useExpensesListQuery(
  legalEntityId: string,
  page: number,
  pageSize: number,
  search: string,
  filters: ExpenseFilters,
) {
  const tenant = useActiveTenantIdSafe() ?? "no-tenant";
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const { expenseRepository } = getFinanceContainer();

  return useQuery({
    queryKey: ["finance", "expenses", "list", tenant, legalEntityId, page, pageSize, search, filters],
    queryFn: () => expenseRepository.listExpenses(legalEntityId, page, pageSize, search || undefined, filters),
    enabled: canViewExpenses && Boolean(legalEntityId),
  });
}

export function useExpenseDetailQuery(expenseId: string) {
  const tenant = useActiveTenantIdSafe() ?? "no-tenant";
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const { expenseRepository } = getFinanceContainer();

  return useQuery({
    queryKey: ["finance", "expenses", "detail", tenant, expenseId],
    queryFn: () => expenseRepository.getExpense(expenseId),
    enabled: canViewExpenses && Boolean(expenseId),
  });
}

export function useExpenseCategoriesQuery(
  legalEntityId: string,
  page: number,
  search: string,
  isActive?: boolean,
) {
  const tenant = useActiveTenantIdSafe() ?? "no-tenant";
  const canViewExpenses = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const canManage = usePermission(FINANCE_PERMISSIONS.EXPENSE_CATEGORIES_MANAGE);
  const { expenseRepository } = getFinanceContainer();

  return useQuery({
    queryKey: ["finance", "expense-categories", "list", tenant, legalEntityId, page, search, isActive],
    queryFn: () => expenseRepository.listCategories(legalEntityId, page, 50, search || undefined, isActive),
    enabled: (canViewExpenses || canManage) && Boolean(legalEntityId),
  });
}

export function useExpenseReportsQuery(params: {
  legalEntityId?: string;
  categoryId?: string;
  branchId?: string;
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const tenant = useActiveTenantIdSafe() ?? "no-tenant";
  const canView = usePermission(FINANCE_PERMISSIONS.EXPENSES_VIEW);
  const canViewReports = usePermission(FINANCE_PERMISSIONS.EXPENSE_REPORTS_VIEW);
  const { expenseRepository } = getFinanceContainer();

  return useQuery({
    queryKey: ["finance", "expense-reports", tenant, params],
    queryFn: () => expenseRepository.getReports(params),
    enabled: (canView || canViewReports) && Boolean(params.legalEntityId),
  });
}

export function useExpenseMutations() {
  const queryClient = useQueryClient();
  const { expenseRepository } = getFinanceContainer();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["finance", "expenses"] });
    void queryClient.invalidateQueries({ queryKey: ["finance", "expense-categories"] });
    void queryClient.invalidateQueries({ queryKey: ["finance", "expense-reports"] });
    void queryClient.invalidateQueries({ queryKey: ["finance", "journals"] });
    void queryClient.invalidateQueries({ queryKey: ["finance", "ledger"] });
    void queryClient.invalidateQueries({ queryKey: ["finance", "trial-balance"] });
  };

  const createCategory = useMutation({
    mutationFn: (input: ExpenseCategoryInput) => expenseRepository.createCategory(input),
    onSuccess: invalidate,
  });

  const updateCategory = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExpenseCategoryInput }) =>
      expenseRepository.updateCategory(id, input),
    onSuccess: invalidate,
  });

  const toggleCategoryStatus = useMutation({
    mutationFn: ({ id, isActive, rowVersion }: { id: string; isActive: boolean; rowVersion?: number }) =>
      expenseRepository.toggleCategoryStatus(id, isActive, rowVersion),
    onSuccess: invalidate,
  });

  const createExpense = useMutation({
    mutationFn: (input: ExpenseInput) => expenseRepository.createExpense(input),
    onSuccess: invalidate,
  });

  const updateExpense = useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExpenseInput }) =>
      expenseRepository.updateExpense(id, input),
    onSuccess: invalidate,
  });

  const submitExpense = useMutation({
    mutationFn: ({ id, notes, rowVersion }: { id: string; notes?: string; rowVersion?: number }) =>
      expenseRepository.submitExpense(id, notes, rowVersion),
    onSuccess: invalidate,
  });

  const approveExpense = useMutation({
    mutationFn: ({ id, notes, rowVersion }: { id: string; notes?: string; rowVersion?: number }) =>
      expenseRepository.approveExpense(id, notes, rowVersion),
    onSuccess: invalidate,
  });

  const rejectExpense = useMutation({
    mutationFn: ({ id, reason, rowVersion }: { id: string; reason: string; rowVersion?: number }) =>
      expenseRepository.rejectExpense(id, reason, rowVersion),
    onSuccess: invalidate,
  });

  const postExpense = useMutation({
    mutationFn: ({
      id,
      accountingPeriodId,
      settlementAccountId,
      rowVersion,
    }: {
      id: string;
      accountingPeriodId?: string | null;
      settlementAccountId?: string | null;
      rowVersion?: number;
    }) => expenseRepository.postExpense(id, { accountingPeriodId, settlementAccountId, rowVersion }),
    onSuccess: invalidate,
  });

  const cancelExpense = useMutation({
    mutationFn: ({
      id,
      reason,
      reversalPeriodId,
      reversalDate,
      rowVersion,
    }: {
      id: string;
      reason: string;
      reversalPeriodId?: string | null;
      reversalDate?: string | null;
      rowVersion?: number;
    }) =>
      expenseRepository.cancelExpense(id, { reason, reversalPeriodId, reversalDate, rowVersion }),
    onSuccess: invalidate,
  });

  const uploadAttachment = useMutation({
    mutationFn: ({ expenseId, file, title, notes }: { expenseId: string; file: File; title?: string; notes?: string }) =>
      expenseRepository.uploadAttachment(expenseId, file, title, notes),
    onSuccess: invalidate,
  });

  const deleteAttachment = useMutation({
    mutationFn: ({ expenseId, attachmentId }: { expenseId: string; attachmentId: string }) =>
      expenseRepository.deleteAttachment(expenseId, attachmentId),
    onSuccess: invalidate,
  });

  const downloadAttachment = async (expenseId: string, attachmentId: string, fileName: string) => {
    const blob = await expenseRepository.downloadAttachmentBlob(expenseId, attachmentId);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return {
    createCategory,
    updateCategory,
    toggleCategoryStatus,
    createExpense,
    updateExpense,
    submitExpense,
    approveExpense,
    rejectExpense,
    postExpense,
    cancelExpense,
    uploadAttachment,
    deleteAttachment,
    downloadAttachment,
  };
}
