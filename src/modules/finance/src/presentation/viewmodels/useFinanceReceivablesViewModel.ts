"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { usePermission } from "@core/hooks/use-permission";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getFinanceContainer } from "../../../di";
import { FINANCE_PERMISSIONS } from "../../../permission-constants";
import type { FinanceInvoiceDetail, FinanceInvoiceListItem } from "../../domain/entities/Finance";
import { useFinanceIssueInvoice } from "../hooks/useFinanceIssueInvoice";
import { useFinanceScopeOptions } from "../hooks/useFinanceScopeOptions";
import { financeKeys } from "../utils/financeKeys";

/** Client status tab filter on receivables page. */
export type FinanceReceivableStatusFilter = "all" | "outstanding" | "partiallyPaid" | "paid";

/** Localized validation & fallback strings for Receivables ViewModel. */
export interface FinanceReceivablesMessages {
  fallbackError: string;
  issueValidation: string;
}

function matchesStatus(item: FinanceInvoiceListItem, statusFilter: FinanceReceivableStatusFilter) {
  if (statusFilter === "all") return true;
  if (statusFilter === "outstanding") return item.outstandingAmount > 0;
  if (statusFilter === "paid") {
    return item.status === "Paid" || (item.outstandingAmount === 0 && item.paidAmount > 0);
  }
  return item.status === "PartiallyPaid" || (item.outstandingAmount > 0 && item.paidAmount > 0);
}

/**
 * ViewModel for `/finance/receivables`.
 * Supports server-side Branch/Site/Department filtering, tenant-scoped caching,
 * manual Finance invoice issuance, and consolidated cross-branch invoice detail inspection
 * including redacted `"Other branches (restricted)"` line rows.
 */
export function useFinanceReceivablesViewModel(messages: FinanceReceivablesMessages) {
  const { financeRepository } = getFinanceContainer();
  const { fallbackError, issueValidation } = messages;

  const canView = usePermission(FINANCE_PERMISSIONS.RECEIVABLES_VIEW);
  const canIssueInvoice = usePermission(FINANCE_PERMISSIONS.RECEIVABLES_CREATE);
  const canCreatePayment = usePermission(FINANCE_PERMISSIONS.PAYMENTS_CREATE);
  const canAllocatePayment = usePermission(FINANCE_PERMISSIONS.PAYMENT_ALLOCATIONS_UPDATE);
  const canRecordPayment = canCreatePayment && canAllocatePayment;
  const canSearchContacts = usePermission(SYSTEM_PERMISSIONS.CONTACT_VIEW);

  const venueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue/resources"],
    fallbackWhenUnloadedAndUnauthenticated: false,
  });

  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [branchFilter, setBranchFilter] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<FinanceReceivableStatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [inspectedInvoiceId, setInspectedInvoiceId] = useState<string | null>(null);

  const scopeOptions = useFinanceScopeOptions(branchFilter);
  const tenantScope = scopeOptions.tenantScope;

  const listFilter = useMemo(
    () => ({
      page,
      pageSize,
      branchId: branchFilter || undefined,
      siteId: siteFilter || undefined,
      departmentId: departmentFilter || undefined,
    }),
    [branchFilter, departmentFilter, page, pageSize, siteFilter],
  );

  const invoicesQuery = useQuery({
    queryKey: financeKeys.invoices(tenantScope ?? "none", listFilter),
    queryFn: () => financeRepository.getInvoices(listFilter),
    enabled: Boolean(tenantScope) && canView,
  });

  const detailQuery = useQuery<FinanceInvoiceDetail>({
    queryKey: financeKeys.invoiceDetail(tenantScope ?? "none", inspectedInvoiceId ?? ""),
    queryFn: () => financeRepository.getInvoiceById(inspectedInvoiceId!),
    enabled: Boolean(tenantScope) && canView && Boolean(inspectedInvoiceId),
  });

  const issueHook = useFinanceIssueInvoice({
    tenantScope,
    canSearchContacts,
    fallbackError,
    validationMessage: issueValidation,
    onIssued: (id) => setInspectedInvoiceId(id),
  });

  const rawItems = invoicesQuery.data?.items;
  const items = useMemo(() => rawItems ?? [], [rawItems]);

  const filteredItems = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!matchesStatus(item, statusFilter)) return false;
      if (!trimmed) return true;
      return (
        item.invoiceNumber.toLowerCase().includes(trimmed) ||
        (item.payerDisplayName?.toLowerCase().includes(trimmed) ?? false) ||
        (item.sourceEntityTypeKey?.toLowerCase().includes(trimmed) ?? false)
      );
    });
  }, [items, searchQuery, statusFilter]);

  const handleBranchFilterChange = useCallback((nextBranch: string) => {
    setBranchFilter(nextBranch);
    setDepartmentFilter("");
    setPage(1);
  }, []);

  const handleSiteFilterChange = useCallback((nextSite: string) => {
    setSiteFilter(nextSite);
    setPage(1);
  }, []);

  const handleDepartmentFilterChange = useCallback((nextDept: string) => {
    setDepartmentFilter(nextDept);
    setPage(1);
  }, []);

  const resetScope = useCallback(() => {
    setBranchFilter("");
    setSiteFilter("");
    setDepartmentFilter("");
    setPage(1);
  }, []);

  const { refetch } = invoicesQuery;

  return {
    canView,
    canIssueInvoice,
    canRecordPayment,
    canSearchContacts,
    venueEnabled,
    scopeOptions,
    page,
    setPage,
    totalCount: invoicesQuery.data?.totalCount ?? 0,
    totalPages: Math.max(invoicesQuery.data?.totalPages ?? 1, 1),
    loading: invoicesQuery.isLoading,
    error: invoicesQuery.error ?? null,
    refetch,
    branchFilter,
    setBranchFilter: handleBranchFilterChange,
    siteFilter,
    setSiteFilter: handleSiteFilterChange,
    departmentFilter,
    setDepartmentFilter: handleDepartmentFilterChange,
    resetScope,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    invoices: filteredItems,
    inspectedInvoiceId,
    setInspectedInvoiceId,
    inspectedInvoice: detailQuery.data ?? null,
    detailLoading: detailQuery.isLoading,
    ...issueHook,
  };
}
